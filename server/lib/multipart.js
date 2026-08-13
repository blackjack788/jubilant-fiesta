import { HttpError, readBody } from './http.js';

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB per request

function indexOfAll(buf, needle) {
  const positions = [];
  let i = buf.indexOf(needle, 0);
  while (i !== -1) {
    positions.push(i);
    i = buf.indexOf(needle, i + needle.length);
  }
  return positions;
}

function parseHeaders(raw) {
  const headers = {};
  for (const line of raw.split('\r\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    headers[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
  }
  return headers;
}

/** Pull a parameter out of a Content-Disposition header, quoted or bare. */
function dispositionParam(disposition, key) {
  const quoted = disposition.match(new RegExp(`${key}="([^"]*)"`, 'i'));
  if (quoted) return quoted[1];
  const bare = disposition.match(new RegExp(`${key}=([^;]+)`, 'i'));
  return bare ? bare[1].trim() : null;
}

/**
 * Parse a multipart/form-data request body.
 * Returns { fields: {name: value}, files: [{ field, filename, mimeType, data }] }.
 *
 * The whole body is buffered, which is the right trade for a firm-scale document
 * store: uploads are capped at MAX_UPLOAD_BYTES and rejected above that.
 */
export async function parseMultipart(req) {
  const contentType = req.headers['content-type'] || '';
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!match) throw new HttpError(400, 'Expected multipart/form-data with a boundary');

  const boundary = (match[1] || match[2]).trim();
  const body = await readBody(req, MAX_UPLOAD_BYTES);
  const delimiter = Buffer.from(`--${boundary}`);
  const positions = indexOfAll(body, delimiter);

  if (positions.length < 2) throw new HttpError(400, 'Malformed multipart body');

  const fields = {};
  const files = [];

  for (let i = 0; i < positions.length - 1; i++) {
    const afterDelimiter = positions[i] + delimiter.length;

    // "--" immediately after the delimiter marks the closing boundary.
    if (body[afterDelimiter] === 0x2d && body[afterDelimiter + 1] === 0x2d) break;

    // Skip the CRLF that follows the delimiter, and drop the CRLF before the next one.
    const start = afterDelimiter + 2;
    const end = positions[i + 1] - 2;
    if (end <= start) continue;

    const part = body.subarray(start, end);
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) continue;

    const headers = parseHeaders(part.subarray(0, headerEnd).toString('utf8'));
    const disposition = headers['content-disposition'] || '';
    const name = dispositionParam(disposition, 'name');
    if (!name) continue;

    const data = part.subarray(headerEnd + 4);
    const filename = dispositionParam(disposition, 'filename');

    if (filename !== null && filename !== '') {
      files.push({
        field: name,
        filename,
        mimeType: headers['content-type'] || 'application/octet-stream',
        data,
      });
    } else if (filename === null) {
      fields[name] = data.toString('utf8');
    }
  }

  return { fields, files };
}
