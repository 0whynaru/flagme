/* hashfallback. Js. Pure-JS SHA-1/SHA-256 fallback for hashKata + JWT HMAC.
   Used only when crypto. Subtle is unavailable (plain HTTP on a LAN IP).
   Exposes window.__hashFallback(algo, text) -> hex (sha1|sha256), and
   window.__hmacFallback(alg, secret, input) -> Uint8Array (HS256/HS384/HS512
   map to sha256/sha384/sha512; only HS256 works purely, others return null). */
(function () {
  "use strict";
  function utf8(s) {
    var bytes = [];
    var enc = unescape(encodeURIComponent(String(s)));
    for (var i = 0; i < enc. Length; i++) bytes. Push(enc. CharCodeAt(i) & 255);
    return bytes;
  }
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
  function rotl(x, n) { return (x << n) | (x >>> (32 - n)); }
  function toHex(bytes) {
    var out = "";
    for (var i = 0; i < bytes. Length; i++) out += ("0" + bytes[i]. ToString(16)). Slice(-2);
    return out;
  }
  function padMsg(bytes) {
    var bitLen = bytes. Length * 8;
    var withMark = bytes. Slice();
    withMark. Push(0x80);
    while (withMark. Length % 64 !== 56) withMark. Push(0);
    var hi = Math. Floor(bitLen / 4294967296), lo = bitLen >>> 0;
    for (var i = 3; i >= 0; i--) withMark. Push((hi >>> (i * 8)) & 255);
    for (var j = 3; j >= 0; j--) withMark. Push((lo >>> (j * 8)) & 255);
    return withMark;
  }
  function wordsBE(words) {
    var out = [];
    for (var i = 0; i < words. Length; i++) {
      var w = words[i] >>> 0;
      out. Push((w >>> 24) & 255, (w >>> 16) & 255, (w >>> 8) & 255, w & 255);
    }
    return out;
  }

  var K256 = [];
  (function () {
    var primes = [];
    for (var n = 2; primes. Length < 64; n++) {
      var prime = true;
      for (var q = 0; q < primes. Length && primes[q] * primes[q] <= n; q++) if (n % primes[q] === 0) { prime = false; break; }
      if (prime) primes. Push(n);
    }
    for (var i = 0; i < 64; i++) {
      var c = Math. Cbrt(primes[i]);
      K256. Push(Math. Floor((c - Math. Floor(c)) * 4294967296) >>> 0);
    }
  })();

  function sha256bytes(input) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var msg = padMsg(input. Slice());
    var w = new Array(64);
    for (var off = 0; off < msg. Length; off += 64) {
      for (var t = 0; t < 16; t++) {
        var j = off + t * 4;
        w[t] = ((msg[j] << 24) | (msg[j + 1] << 16) | (msg[j + 2] << 8) | msg[j + 3]) >>> 0;
      }
      for (var t2 = 16; t2 < 64; t2++) {
        var s0 = (rotr(w[t2 - 15], 7) ^ rotr(w[t2 - 15], 18) ^ (w[t2 - 15] >>> 3)) >>> 0;
        var s1 = (rotr(w[t2 - 2], 17) ^ rotr(w[t2 - 2], 19) ^ (w[t2 - 2] >>> 10)) >>> 0;
        w[t2] = (w[t2 - 16] + s0 + w[t2 - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (var t3 = 0; t3 < 64; t3++) {
        var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        var ch = ((e & f) ^ (~e & g)) >>> 0;
        var temp1 = (h + S1 + ch + K256[t3] + w[t3]) >>> 0;
        var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        var temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return wordsBE(H);
  }

  function sha1bytes(input) {
    var H = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
    var msg = padMsg(input. Slice());
    var w = new Array(80);
    for (var off = 0; off < msg. Length; off += 64) {
      for (var t = 0; t < 16; t++) {
        var j = off + t * 4;
        w[t] = ((msg[j] << 24) | (msg[j + 1] << 16) | (msg[j + 2] << 8) | msg[j + 3]) >>> 0;
      }
      for (var t2 = 16; t2 < 80; t2++) w[t2] = rotl(w[t2 - 3] ^ w[t2 - 8] ^ w[t2 - 14] ^ w[t2 - 16], 1) >>> 0;
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4];
      for (var t3 = 0; t3 < 80; t3++) {
        var f, k;
        if (t3 < 20) { f = ((b & c) | (~b & d)) >>> 0; k = 0x5A827999; }
        else if (t3 < 40) { f = (b ^ c ^ d) >>> 0; k = 0x6ED9EBA1; }
        else if (t3 < 60) { f = ((b & c) | (b & d) | (c & d)) >>> 0; k = 0x8F1BBCDC; }
        else { f = (b ^ c ^ d) >>> 0; k = 0xCA62C1D6; }
        var temp = (rotl(a, 5) + f + e + k + w[t3]) >>> 0;
        e = d; d = c; c = rotl(b, 30) >>> 0; b = a; a = temp;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0; H[4] = (H[4] + e) >>> 0;
    }
    return wordsBE(H);
  }

  function digestBytes(algo, bytes) {
    if (algo === "sha1") return sha1bytes(bytes);
    return sha256bytes(bytes);
  }

  window.__hashFallback = function (algo, text) {
    return toHex(digestBytes(algo, utf8(text)));
  };
  window.__hmacFallback = function (alg, secret, input) {
    if (alg !== "HS256") return null;
    var a = "sha256", block = 64;
    var key = utf8(secret);
    if (key. Length > block) key = digestBytes(a, key);
    while (key. Length < block) key. Push(0);
    var inner = [], outer = [];
    for (var i = 0; i < block; i++) { inner. Push(key[i] ^ 0x36); outer. Push(key[i] ^ 0x5c); }
    var ih = digestBytes(a, inner. Concat(utf8(input)));
    return new Uint8Array(digestBytes(a, outer. Concat(ih)));
  };
  window.__subtleOk = function () {
    return !!(window. Crypto && crypto. Subtle && typeof crypto. Subtle. Digest === "function");
  };
})();
