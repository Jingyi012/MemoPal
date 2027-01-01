// query-string 7 calls the CommonJS export directly. The patched decoder is ESM.
module.exports = require('decode-uri-component').default;
