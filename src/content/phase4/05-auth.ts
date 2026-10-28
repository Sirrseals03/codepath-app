import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p4-auth',
  title: 'Authentication, passwords and tokens',
  minutes: 18,
  summary:
    'Know who is calling and what they may do: salted password hashing, constant-time comparison, sessions vs tokens, how JWTs work, and the OWASP basics.',
  blocks: [
    { kind: 'text', md: md`
      Two questions, two words that are easy to mix up:

      - **Authentication** (authn): *who are you?* Proving identity - password, token, passkey.
        Failure: **401 Unauthorized** (yes, the name is misleading).
      - **Authorization** (authz): *what may you do?* Checking permissions on **every** request.
        Failure: **403 Forbidden**.
    ` },
    { kind: 'mcq', q: 'Bob is logged in with a valid token and sends `DELETE /tasks/31`, but task 31 belongs to Ada. What should the API answer?',
      options: [
        '401 Unauthorized',
        '403 Forbidden (or 404 to avoid revealing that the task exists)',
        '200 OK - he is logged in',
        '409 Conflict',
      ],
      answer: 1,
      explain:
        'Bob is authenticated, so 401 is wrong; he is not *authorized* for this resource. 403 is the textbook answer. Many APIs (GitHub, for one) answer 404 instead, so outsiders cannot even learn which ids exist. Both beat "200, deleted".' },
    { kind: 'text', md: md`
      ## Never store passwords
      Databases leak - through bugs, backups, stolen laptops. People reuse passwords, so a leaked
      password table unlocks their email and bank too. So you store a **hash**: a one-way function of the
      password. At login, hash what the user typed and compare.

      But a plain fast hash like SHA-256 is not enough:
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import hashlib

        ada = hashlib.sha256(b"hunter2").hexdigest()
        bob = hashlib.sha256(b"hunter2").hexdigest()
        print(ada == bob, len(ada))
      `,
      options: ['False 64', 'True 64', 'True 32', 'False 32'],
      answer: 1,
      explain:
        'Hashing is deterministic: same input, same output. So everyone with the same password has the same hash, and attackers use precomputed tables of common passwords. 64 hex characters = 32 bytes = 256 bits.' },
    { kind: 'text', md: md`
      ## Salted, slow hashing
      - A **salt** is random bytes generated **per user** and stored next to the hash. Equal passwords
        now hash differently, and precomputed tables are useless. A salt is not secret.
      - A **slow** algorithm with many iterations makes each guess expensive. A GPU can try billions of
        SHA-256 guesses per second; with PBKDF2 at 600,000 iterations (OWASP's current guidance for
        PBKDF2-SHA256), that drops by a factor of 600,000.

      In real apps use a vetted library (Argon2id or bcrypt via \`pwdlib\`/\`argon2-cffi\`), or the standard
      library's \`hashlib.pbkdf2_hmac\`. This is what you write on your Mac:
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      import hashlib, hmac, secrets

      ITERATIONS = 600_000   # OWASP guidance for PBKDF2-SHA256

      def hash_password(password: str) -> str:
          salt = secrets.token_bytes(16)
          digest = hashlib.pbkdf2_hmac(
              "sha256", password.encode(), salt, ITERATIONS)
          return "$".join(["pbkdf2_sha256", str(ITERATIONS),
                           salt.hex(), digest.hex()])

      def verify_password(password: str, stored: str) -> bool:
          _algo, iters, salt_hex, hash_hex = stored.split("$")
          digest = hashlib.pbkdf2_hmac(
              "sha256", password.encode(),
              bytes.fromhex(salt_hex), int(iters))
          return hmac.compare_digest(digest.hex(), hash_hex)
    ` },
    { kind: 'text', md: md`
      The stored string carries everything needed to verify later: algorithm, iterations, salt and hash.
      That also lets you **raise the iteration count** over time - rehash on the user's next successful login.

      > The app's browser Python has no \`hashlib.pbkdf2_hmac\`, so runnable code here uses
      > \`pbkdf2_sha256\` below: the same algorithm (RFC 8018), built from HMAC-SHA256 in a few lines. On your
      > Mac, \`pbkdf2_sha256(pw, salt, n) == hashlib.pbkdf2_hmac("sha256", pw, salt, n)\` is True. It is here to
      > show how PBKDF2 works - never roll your own crypto in production.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import hashlib, hmac, secrets

      def pbkdf2_sha256(password, salt, iterations):
          """PBKDF2-HMAC-SHA256 (RFC 8018), one 32-byte block."""
          u = hmac.new(password, salt + b"\x00\x00\x00\x01",
                       hashlib.sha256).digest()
          out = int.from_bytes(u, "big")
          for _ in range(iterations - 1):        # chain HMACs...
              u = hmac.new(password, u, hashlib.sha256).digest()
              out ^= int.from_bytes(u, "big")    # ...and XOR them
          return out.to_bytes(32, "big")

      salt = secrets.token_bytes(16)
      stored = pbkdf2_sha256(b"correct horse", salt, 1_000)
      again = pbkdf2_sha256(b"correct horse", salt, 1_000)
      wrong = pbkdf2_sha256(b"Correct horse", salt, 1_000)
      print(len(stored), hmac.compare_digest(stored, again),
            hmac.compare_digest(stored, wrong))
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import hashlib, hmac, secrets

        def pbkdf2_sha256(pw, salt, iterations):
            u = hmac.new(pw, salt + b"\x00\x00\x00\x01",
                         hashlib.sha256).digest()
            out = int.from_bytes(u, "big")
            for _ in range(iterations - 1):
                u = hmac.new(pw, u, hashlib.sha256).digest()
                out ^= int.from_bytes(u, "big")
            return out.to_bytes(32, "big")

        salt1, salt2 = secrets.token_bytes(16), secrets.token_bytes(16)
        d1 = pbkdf2_sha256(b"hunter2", salt1, 100)
        d2 = pbkdf2_sha256(b"hunter2", salt2, 100)
        check = pbkdf2_sha256(b"hunter2", salt1, 100)
        print(d1 == d2, check == d1)
      `,
      options: ['True True', 'False True', 'False False', 'True False'],
      answer: 1,
      explain:
        'Different random salts give different digests for the same password, so a leaked table reveals nothing about who shares a password. Re-hashing with the **stored** salt reproduces the digest exactly - that is how login verification works.' },
    { kind: 'mcq', q: 'Which way of storing passwords is acceptable?',
      options: [
        'Plain text, but in a database with a strong admin password',
        'Base64-encoded',
        'Encrypted with AES, key in the app config',
        'A slow, salted hash (Argon2id, bcrypt, or PBKDF2 with many iterations)',
      ],
      answer: 3,
      explain:
        'Base64 is an *encoding* - anyone can decode it. Encryption is *reversible*: whoever steals the key (often stolen along with the database) gets every password. A slow salted hash cannot be reversed; an attacker can only guess, slowly, one user at a time.' },
    { kind: 'text', md: md`
      ## Constant-time comparison
      \`a == b\` on strings stops at the first different character, so comparing a guess to a secret takes
      slightly longer the more leading characters are right. Measured over many requests, that **timing
      leak** lets an attacker discover a secret token or signature byte by byte. \`hmac.compare_digest(a, b)\`
      always takes the same time for equal-length inputs. Use it whenever you compare secrets.
    ` },
    { kind: 'text', md: md`
      ## Sessions vs tokens
      After login, the client needs something to send with every request.

      - **Server-side session**: the server stores \`session_id -> user\` (database or Redis) and sends the
        id in a cookie (\`HttpOnly; Secure; SameSite=Lax\`). Logout = delete the row: instant revocation.
      - **Signed token** (often a JWT): the server signs claims like "user 42, expires 10:30" and the client
        sends \`Authorization: Bearer <token>\`. The server only verifies the signature - no lookup, so it scales
        easily across services - but a token stays valid until it **expires**. Keep lifetimes short
        (minutes) and use refresh tokens.
    ` },
    { kind: 'mcq', q: 'What is a real advantage of server-side sessions over stateless JWT access tokens?',
      options: [
        'Sessions need no storage at all',
        'You can revoke a session instantly (logout, stolen device) by deleting it on the server',
        'Sessions work without HTTPS',
        'Sessions are more readable for the client',
      ],
      answer: 1,
      explain:
        'Revocation is the big trade-off. A JWT is valid until `exp` because the server checks only its signature; revoking one early means keeping a denylist - which is a session store again. Nothing works safely without HTTPS.' },
    { kind: 'text', md: md`
      ## How a JWT is built
      A JWT is three **base64url** parts joined by dots: \`header.payload.signature\`.

      - Header: \`{"alg": "HS256", "typ": "JWT"}\`
      - Payload ("claims"): \`{"sub": "42", "exp": 1767225600}\` - subject (user id) and expiry (Unix time).
      - Signature: \`HMAC-SHA256(secret, header + "." + payload)\`.

      Anyone can **read** a JWT. The signature only guarantees nobody **changed** it.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import base64, json

        token = ("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"
                 ".eyJzdWIiOiI0MiIsInJvbGUiOiJhZG1pbiJ9"
                 ".c2lnbmF0dXJlLWlnbm9yZWQ")
        header, payload, signature = token.split(".")
        payload += "=" * (-len(payload) % 4)   # restore padding
        print(json.loads(base64.urlsafe_b64decode(payload)))
      `,
      options: [
        "{'alg': 'HS256', 'typ': 'JWT'}",
        "{'sub': '42', 'role': 'admin'}",
        'InvalidSignatureError',
        'Nothing readable: the payload is encrypted',
      ],
      answer: 1,
      explain:
        'The payload is just base64url-encoded JSON, decodable without any key - we never even looked at the signature. Never put secrets (passwords, personal data) in a JWT. The header is the *first* part, not the second.' },
    { kind: 'text', md: md`
      ## JWT pitfalls
      - **Pin the algorithm** when verifying. Never trust the token's own \`alg\` header: the classic attack sets
        \`"alg": "none"\` (no signature) or switches algorithms.
      - **Strong secret**: HS256 secrets can be brute-forced offline. Use \`secrets.token_urlsafe(32)\` or more,
        from an environment variable - never committed to git.
      - **Always set and check \`exp\`**, and keep it short.
      - Storing tokens in browser \`localStorage\` means any XSS bug can steal them.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      import jwt   # pip install pyjwt

      token = jwt.encode({"sub": "42", "exp": expires_at},
                         SECRET, algorithm="HS256")

      claims = jwt.decode(token, SECRET, algorithms=["HS256"])
      # raises jwt.ExpiredSignatureError / jwt.InvalidTokenError
    ` },
    { kind: 'mcq', q: 'What is wrong with this verification code?',
      code: md`
        header = jwt.get_unverified_header(token)
        claims = jwt.decode(token, KEY,
                            algorithms=[header["alg"]])
      `,
      lang: 'python',
      options: [
        'Nothing, it uses the algorithm the token was made with',
        'The attacker controls the header, so they choose the algorithm (e.g. "none", or HS256 with a public key) - pin `algorithms=["HS256"]`',
        '`get_unverified_header` is too slow',
        'JWTs do not have headers',
      ],
      answer: 1,
      explain:
        'Everything in a token is attacker-controlled until verified. Letting the token pick its own verification algorithm is a well-known real-world vulnerability. Your server decides which algorithms it accepts.' },
    { kind: 'text', md: md`
      ## OWASP basics for APIs
      The **OWASP Top 10** lists the most common web security failures. The ones you will meet first:

      - **Broken access control**: checking login but not *ownership*. \`/invoices/1043\` must verify the
        invoice belongs to the caller - on every request, in the service layer.
      - **Injection**: building SQL or shell commands from strings. Use parameterized queries.
      - **Cryptographic failures**: plain or fast-hashed passwords, no HTTPS, weak secrets.
      - **Authentication failures**: no rate limit on login (credential stuffing), and error messages that
        reveal which emails exist. Answer "invalid email or password" either way.
      - **Security misconfiguration**: debug mode in production, default secrets, wide-open CORS.
    ` },
    { kind: 'mcq', q: 'Any logged-in user can read any invoice by changing the number in `GET /invoices/1043`. Which category is this?',
      options: [
        'Injection',
        'Broken access control (an IDOR: insecure direct object reference)',
        'Cryptographic failure',
        'Not a vulnerability: the user is authenticated',
      ],
      answer: 1,
      explain:
        'Authentication worked; authorization was never checked. Fix it by loading the invoice *for this user* (filter by owner) and returning 404 or 403 otherwise. Random UUIDs instead of 1043 make guessing harder but are not a fix on their own.' },
    { kind: 'exercise', id: 'p4-auth-ex', lang: 'python',
      prompt: md`
        Build a mini signed token (the core idea of a JWT) with an expiry, using an **injected clock**
        \`now()\` that returns Unix time in seconds, so tests control time.

        \`sign_token(user_id, secret, ttl, now)\` returns \`"<payload>.<signature>"\`:
        - \`ttl\` must be a positive int, else \`ValueError\`.
        - payload = \`b64e\` of the JSON \`{"sub": user_id, "exp": int(now()) + ttl}\`
        - signature = \`b64e\` of \`hmac.new(secret, payload.encode(), hashlib.sha256).digest()\`

        \`verify_token(token, secret, now)\` returns the user id, or raises:
        - \`InvalidToken\` if it is not exactly two parts or the signature does not match. Compare with
          \`hmac.compare_digest\` on **bytes** (it rejects non-ASCII strings with a TypeError).
        - \`TokenExpired\` (a subclass of \`InvalidToken\`) if \`now() >= exp\`.
      `,
      starter: md`
        import base64, hashlib, hmac, json


        class InvalidToken(Exception):
            pass


        class TokenExpired(InvalidToken):
            pass


        def b64e(data):
            return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


        def b64d(text):
            return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


        def sign_token(user_id, secret, ttl, now):
            payload = b64e(json.dumps({"sub": user_id}).encode())
            return payload + ".unsigned"


        def verify_token(token, secret, now):
            payload, _ = token.split(".")
            return json.loads(b64d(payload))["sub"]
      `,
      solution: md`
        import base64, hashlib, hmac, json


        class InvalidToken(Exception):
            pass


        class TokenExpired(InvalidToken):
            pass


        def b64e(data):
            return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


        def b64d(text):
            return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


        def _signature(payload, secret):
            mac = hmac.new(secret, payload.encode(), hashlib.sha256)
            return b64e(mac.digest())


        def sign_token(user_id, secret, ttl, now):
            if type(ttl) is not int or ttl <= 0:
                raise ValueError("ttl must be a positive int")
            claims = {"sub": user_id, "exp": int(now()) + ttl}
            payload = b64e(json.dumps(claims).encode())
            return payload + "." + _signature(payload, secret)


        def verify_token(token, secret, now):
            parts = token.split(".")
            if len(parts) != 2:
                raise InvalidToken("malformed token")
            payload, signature = parts
            expected = _signature(payload, secret)
            if not hmac.compare_digest(signature.encode(), expected.encode()):
                raise InvalidToken("bad signature")
            claims = json.loads(b64d(payload))
            if now() >= claims["exp"]:
                raise TokenExpired("token expired")
            return claims["sub"]
      `,
      tests: [
        { name: 'sign then verify returns the user id', code: md`
          SECRET = b"k" * 32
          tok = sign_token("42", SECRET, 60, lambda: 1000.0)
          assert verify_token(tok, SECRET, lambda: 1001.0) == "42"
        ` },
        { name: 'token has two url-safe parts and readable claims', code: md`
          import re
          tok = sign_token("42", b"k" * 32, 60, lambda: 1000.7)
          assert tok.count(".") == 1, tok
          assert re.fullmatch(r"[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+", tok), "no padding or +/ allowed"
          claims = json.loads(b64d(tok.split(".")[0]))
          assert claims == {"sub": "42", "exp": 1060}, claims
        ` },
        { name: 'expires exactly at exp (TokenExpired)', code: md`
          S = b"k" * 32
          tok = sign_token("7", S, 60, lambda: 1000)
          assert verify_token(tok, S, lambda: 1059.9) == "7"
          try:
              verify_token(tok, S, lambda: 1060)
          except TokenExpired:
              pass
          else:
              raise AssertionError("expected TokenExpired at now == exp")
          assert issubclass(TokenExpired, InvalidToken)
        ` },
        { name: 'wrong secret is rejected', code: md`
          tok = sign_token("7", b"a" * 32, 60, lambda: 0)
          try:
              verify_token(tok, b"b" * 32, lambda: 1)
          except TokenExpired:
              raise AssertionError("should be InvalidToken, not TokenExpired")
          except InvalidToken:
              pass
          else:
              raise AssertionError("expected InvalidToken")
        ` },
        { name: 'forged payload with the old signature is rejected', code: md`
          S = b"k" * 32
          tok = sign_token("7", S, 60, lambda: 0)
          _, sig = tok.split(".")
          forged = b64e(json.dumps({"sub": "admin", "exp": 99999999999}).encode())
          try:
              verify_token(forged + "." + sig, S, lambda: 1)
          except InvalidToken:
              pass
          else:
              raise AssertionError("forged token accepted!")
        ` },
        { name: 'tampered signature is rejected', code: md`
          S = b"k" * 32
          tok = sign_token("7", S, 60, lambda: 0)
          bad = tok[:-1] + ("A" if tok[-1] != "A" else "B")
          try:
              verify_token(bad, S, lambda: 1)
          except InvalidToken:
              pass
          else:
              raise AssertionError("expected InvalidToken")
        ` },
        { name: 'malformed tokens raise InvalidToken, not other errors', code: md`
          for bad in ["", "abc", "a.b.c", "a.", ".", "é.é"]:
              try:
                  verify_token(bad, b"k" * 32, lambda: 0)
              except InvalidToken:
                  pass
              else:
                  raise AssertionError(f"expected InvalidToken for {bad!r}")
        ` },
        { name: 'signature is compared with hmac.compare_digest', code: md`
          from unittest.mock import patch
          import hmac as _hmac
          tok = sign_token("7", b"k" * 32, 60, lambda: 0)
          with patch("hmac.compare_digest", wraps=_hmac.compare_digest) as spy:
              verify_token(tok, b"k" * 32, lambda: 1)
          assert spy.called, "use hmac.compare_digest (import hmac) for the signature check"
        ` },
        { name: 'ttl must be a positive int', code: md`
          for bad in [0, -5, 1.5, "60"]:
              try:
                  sign_token("7", b"k" * 32, bad, lambda: 0)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"expected ValueError for ttl={bad!r}")
        ` },
        { name: 'different users get different signatures', code: md`
          S = b"k" * 32
          a = sign_token("ada", S, 60, lambda: 0)
          b = sign_token("bob", S, 60, lambda: 0)
          assert a.split(".")[1] != b.split(".")[1]
          assert verify_token(b, S, lambda: 0) == "bob"
        ` },
      ],
      hints: [
        'Write a helper `_signature(payload, secret)` returning `b64e(hmac.new(secret, payload.encode(), hashlib.sha256).digest())` and use it in both functions - signing and verifying must compute exactly the same thing.',
        'In `verify_token`, check the shape first (`token.split(".")` must give 2 parts), then the signature, and only then decode the payload and look at `exp`. Never trust claims before the signature is verified.',
        'Compare `signature.encode()` with `expected.encode()` using `hmac.compare_digest` - bytes work even for non-ASCII input. Expired means `now() >= claims["exp"]`.',
      ] },
  ],
  cards: [
    { front: 'Authentication vs authorization?', back: 'Authn: who are you (fails with 401). Authz: what may you do (fails with 403, or 404 to hide existence).' },
    { front: 'Why salt password hashes?', back: 'A random per-user salt makes equal passwords hash differently and defeats precomputed tables. It is stored next to the hash; it is not secret.' },
    { front: 'Why must password hashing be slow?', back: 'So each guess against a leaked hash is expensive: Argon2id, bcrypt, or PBKDF2 with ~600k iterations instead of one fast SHA-256.' },
    { front: 'Why hmac.compare_digest instead of ==?', back: '== stops at the first difference, leaking timing information about how much of a secret matched. compare_digest takes constant time.' },
    { front: 'Parts of a JWT?', back: 'header.payload.signature, each base64url. Payload is readable by anyone; the signature only proves it was not changed.' },
    { front: 'Sessions vs JWTs trade-off?', back: 'Sessions: server lookup per request, instant revocation. JWTs: stateless verification, but valid until exp - keep them short-lived.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'Which pairing of status codes is right?',
        options: [
          'No token at all -> 403; valid token but not an admin -> 401',
          'No token at all -> 401; valid token but not an admin -> 403',
          'Both -> 400',
          'Both -> 404',
        ],
        answer: 1,
        explain:
          'No or invalid credentials: you are not authenticated, 401 (with a `WWW-Authenticate` header). Known user without permission: 403. Swapping them is one of the most common API review comments.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import hmac

          try:
              print(hmac.compare_digest("tok", "tök"))
          except TypeError:
              print("TypeError")
          print(hmac.compare_digest(b"tok", "tök".encode()))
        `,
        options: ['False\nFalse', 'TypeError\nFalse', 'TypeError\nTypeError', 'False\nTypeError'],
        answer: 1,
        explain:
          '`compare_digest` accepts str only if both are ASCII; an attacker-supplied "ö" would crash your verifier with a 500. Encoding both sides to bytes first makes it work for any input - and simply return False.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import base64

          stored = "aHVudGVyMg=="   # "encrypted" password
          print(base64.b64decode(stored).decode())
        `,
        options: ['aHVudGVyMg==', 'hunter2', 'UnicodeDecodeError', 'A random-looking string'],
        answer: 1,
        explain:
          'Base64 is an encoding for moving bytes through text channels, not protection: decoding needs no key. If you can get the password back, so can an attacker. Passwords need a one-way, salted, slow hash.' },
      { kind: 'mcq', q: 'Your login endpoint answers "No account with that email" or "Wrong password". What is the problem?',
        options: [
          'None, it is user-friendly',
          'It lets attackers enumerate which emails have accounts; answer "Invalid email or password" for both',
          'It should return 500 instead',
          'It reveals the password',
        ],
        answer: 1,
        explain:
          'User enumeration turns a guess-everything attack into a targeted one and leaks who uses your service. Use one message and similar timing for both cases (and rate-limit login attempts).' },
      { kind: 'mcq', q: 'Where should a browser app keep its session identifier?',
        options: [
          'In localStorage, so JavaScript can add it to requests',
          'In a cookie flagged HttpOnly, Secure and SameSite',
          'In the URL query string',
          'In a hidden form field on every page',
        ],
        answer: 1,
        explain:
          'HttpOnly hides the cookie from JavaScript (so XSS cannot read it), Secure sends it only over HTTPS, and SameSite blocks most cross-site request forgery. URLs end up in logs, browser history and Referer headers.' },
      { kind: 'mcq', q: 'You use 7-day JWT access tokens. A user reports a stolen laptop. What is the honest assessment?',
        options: [
          'Just delete the user\'s password; the token stops working immediately',
          'The token stays valid until it expires unless you add a denylist check - which is why access tokens should be short-lived (minutes) with revocable refresh tokens',
          'JWTs expire when the laptop goes offline',
          'Change the token\'s payload on the server',
        ],
        answer: 1,
        explain:
          'A JWT is verified by signature only, so nothing on the server "knows" to reject it. Rotating the signing secret logs out everyone. Short access-token lifetimes plus server-side, revocable refresh tokens limit the damage.' },
      { kind: 'mcq', q: 'A teammate wants to keep password salts in a separate, secret vault. Is that needed?',
        options: [
          'Yes, a leaked salt lets attackers reverse the hash',
          'No: the salt\'s job is to be unique per user, not secret; it is stored right next to the hash',
          'Yes, salts must be encrypted with AES',
          'No, because salts are optional',
        ],
        answer: 1,
        explain:
          'Knowing the salt does not let anyone reverse the hash; it only forces attackers to attack each user separately. (A separate, secret "pepper" is an optional extra layer - different thing.)' },
      { kind: 'fill', q: 'Type the standard-library function (module.function) for comparing a received signature with the expected one in constant time:',
        accept: ['hmac.compare_digest', 'hmac.compare_digest()', 'secrets.compare_digest', 'hmac.compare_digest(a, b)'],
        explain: '`hmac.compare_digest(a, b)` (also exposed as `secrets.compare_digest`). Pass bytes, or ASCII-only strings.' },
    ],
    exercise: { kind: 'exercise', id: 'p4-auth-test', lang: 'python',
      prompt: md`
        Write an \`AuthService(clock, iterations=100)\` that does registration and login safely.
        \`clock()\` returns Unix seconds. Use the \`hash_password\`/\`verify_password\` ideas from the lesson, but
        hash with the provided \`pbkdf2_sha256(password_bytes, salt, iterations)\` (on your Mac you would call
        \`hashlib.pbkdf2_hmac\` with far more iterations).

        - \`register(email, password)\`: normalize email (\`strip().lower()\`). Password shorter than 8
          -> \`ValueError\`. Existing email -> \`ConflictError\`. Store
          \`"pbkdf2_sha256$<iterations>$<salt hex>$<hash hex>"\` in \`self.users[email]\` (16-byte random salt
          from \`secrets\`). Never store the password itself.
        - \`login(email, password)\`: normalize the email. If that email has **5 or more** failed attempts in
          the last 15 minutes (a failure at time \`t\` counts while \`now - t < 900\`), raise \`TooManyAttempts\`
          without checking the password. Otherwise: unknown email or wrong password -> record a failure and
          raise \`InvalidCredentials("invalid email or password")\` (same message for both!). Success clears that
          email's failures and returns the normalized email.
        - Compare hashes with \`hmac.compare_digest\`.
      `,
      starter: md`
        import hashlib, hmac, secrets


        def pbkdf2_sha256(password, salt, iterations):
            """PBKDF2-HMAC-SHA256 (RFC 8018), one 32-byte block. Provided."""
            u = hmac.new(password, salt + b"\x00\x00\x00\x01",
                         hashlib.sha256).digest()
            out = int.from_bytes(u, "big")
            for _ in range(iterations - 1):
                u = hmac.new(password, u, hashlib.sha256).digest()
                out ^= int.from_bytes(u, "big")
            return out.to_bytes(32, "big")


        class ConflictError(Exception):
            pass


        class InvalidCredentials(Exception):
            pass


        class TooManyAttempts(Exception):
            pass


        class AuthService:
            def __init__(self, clock, iterations=100):
                self.clock = clock
                self.iterations = iterations
                self.users = {}
                self.failures = {}

            def register(self, email, password):
                self.users[email] = password

            def login(self, email, password):
                if self.users.get(email) != password:
                    raise InvalidCredentials("invalid email or password")
                return email
      `,
      solution: md`
        import hashlib, hmac, secrets


        def pbkdf2_sha256(password, salt, iterations):
            """PBKDF2-HMAC-SHA256 (RFC 8018), one 32-byte block. Provided."""
            u = hmac.new(password, salt + b"\x00\x00\x00\x01",
                         hashlib.sha256).digest()
            out = int.from_bytes(u, "big")
            for _ in range(iterations - 1):
                u = hmac.new(password, u, hashlib.sha256).digest()
                out ^= int.from_bytes(u, "big")
            return out.to_bytes(32, "big")


        class ConflictError(Exception):
            pass


        class InvalidCredentials(Exception):
            pass


        class TooManyAttempts(Exception):
            pass


        MAX_FAILURES = 5
        WINDOW = 15 * 60


        class AuthService:
            def __init__(self, clock, iterations=100):
                self.clock = clock
                self.iterations = iterations
                self.users = {}
                self.failures = {}

            def _hash(self, password, salt, iterations):
                return pbkdf2_sha256(password.encode(), salt, iterations)

            def register(self, email, password):
                email = email.strip().lower()
                if len(password) < 8:
                    raise ValueError("password must be at least 8 characters")
                if email in self.users:
                    raise ConflictError("email already registered")
                salt = secrets.token_bytes(16)
                digest = self._hash(password, salt, self.iterations)
                self.users[email] = "$".join(
                    ["pbkdf2_sha256", str(self.iterations), salt.hex(), digest.hex()])

            def _verify(self, password, stored):
                _algo, iters, salt_hex, hash_hex = stored.split("$")
                digest = self._hash(password, bytes.fromhex(salt_hex), int(iters))
                return hmac.compare_digest(digest.hex().encode(), hash_hex.encode())

            def login(self, email, password):
                email = email.strip().lower()
                now = self.clock()
                recent = [t for t in self.failures.get(email, []) if now - t < WINDOW]
                self.failures[email] = recent
                if len(recent) >= MAX_FAILURES:
                    raise TooManyAttempts("too many failed attempts, try later")
                stored = self.users.get(email)
                if stored is None or not self._verify(password, stored):
                    recent.append(now)
                    raise InvalidCredentials("invalid email or password")
                self.failures.pop(email, None)
                return email
      `,
      tests: [
        { name: 'register stores a salted hash, never the password', code: md`
          svc = AuthService(lambda: 0)
          svc.register("ada@x.io", "correct horse")
          stored = svc.users["ada@x.io"]
          assert "correct horse" not in stored, "password stored in plain text!"
          algo, iters, salt, digest = stored.split("$")
          assert algo == "pbkdf2_sha256" and iters == "100", stored
          assert len(salt) == 32 and len(digest) == 64, stored
          expected = pbkdf2_sha256(b"correct horse", bytes.fromhex(salt), 100).hex()
          assert digest == expected, "hash must be pbkdf2_sha256 of the password with that salt"
        ` },
        { name: 'same password, different salts', code: md`
          svc = AuthService(lambda: 0)
          svc.register("a@x.io", "password1")
          svc.register("b@x.io", "password1")
          assert svc.users["a@x.io"] != svc.users["b@x.io"]
        ` },
        { name: 'login works with normalized email', code: md`
          svc = AuthService(lambda: 0)
          svc.register(" Ada@X.io ", "correct horse")
          assert "ada@x.io" in svc.users
          assert svc.login("ADA@x.io ", "correct horse") == "ada@x.io"
        ` },
        { name: 'wrong password and unknown email give the same error', code: md`
          svc = AuthService(lambda: 0)
          svc.register("ada@x.io", "correct horse")
          msgs = []
          for email, pw in [("ada@x.io", "wrong pass"), ("ghost@x.io", "correct horse")]:
              try:
                  svc.login(email, pw)
              except InvalidCredentials as e:
                  msgs.append(str(e))
              else:
                  raise AssertionError("expected InvalidCredentials")
          assert msgs[0] == msgs[1] == "invalid email or password", msgs
        ` },
        { name: 'weak password and duplicate email', code: md`
          svc = AuthService(lambda: 0)
          try:
              svc.register("a@x.io", "short")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
          svc.register("a@x.io", "longenough")
          try:
              svc.register(" A@X.IO", "longenough2")
          except ConflictError:
              pass
          else:
              raise AssertionError("expected ConflictError")
        ` },
        { name: '5 failures lock the account, even for the right password', code: md`
          now = [0]
          svc = AuthService(lambda: now[0])
          svc.register("ada@x.io", "correct horse")
          for i in range(5):
              now[0] = i
              try:
                  svc.login("ada@x.io", "nope nope")
              except InvalidCredentials:
                  pass
          now[0] = 10
          try:
              svc.login("ada@x.io", "correct horse")
          except TooManyAttempts:
              pass
          else:
              raise AssertionError("expected TooManyAttempts")
        ` },
        { name: 'lock lifts once failures are 15 minutes old', code: md`
          now = [0]
          svc = AuthService(lambda: now[0])
          svc.register("ada@x.io", "correct horse")
          for _ in range(5):
              try:
                  svc.login("ada@x.io", "nope nope")
              except InvalidCredentials:
                  pass
          now[0] = 899
          try:
              svc.login("ada@x.io", "correct horse")
          except TooManyAttempts:
              pass
          else:
              raise AssertionError("still locked at 899s")
          now[0] = 900
          assert svc.login("ada@x.io", "correct horse") == "ada@x.io"
        ` },
        { name: 'success resets the failure count', code: md`
          svc = AuthService(lambda: 0)
          svc.register("ada@x.io", "correct horse")
          def fail(n):
              for _ in range(n):
                  try:
                      svc.login("ada@x.io", "bad bad bad")
                  except InvalidCredentials:
                      pass
          fail(4)
          svc.login("ada@x.io", "correct horse")
          fail(4)
          assert svc.login("ada@x.io", "correct horse") == "ada@x.io"
        ` },
        { name: 'lockout is per email, and unknown emails are throttled too', code: md`
          svc = AuthService(lambda: 0)
          svc.register("ada@x.io", "correct horse")
          for _ in range(5):
              try:
                  svc.login("ghost@x.io", "whatever1")
              except InvalidCredentials:
                  pass
          try:
              svc.login("ghost@x.io", "whatever1")
          except TooManyAttempts:
              pass
          else:
              raise AssertionError("unknown emails must be throttled too")
          assert svc.login("ada@x.io", "correct horse") == "ada@x.io"
        ` },
      ],
      hints: [
        'Store hashes like the lesson\'s `hash_password`, using `pbkdf2_sha256(password.encode(), salt, self.iterations)`, then `"$".join(["pbkdf2_sha256", str(self.iterations), salt.hex(), digest.hex()])`. Verifying means splitting that string and re-hashing with the stored salt and iteration count.',
        'Keep `self.failures[email]` as a list of timestamps. At the start of `login`, keep only those with `now - t < 900`; if 5 or more remain, raise TooManyAttempts before touching the password.',
        'Treat "unknown email" and "wrong password" as one branch: `if stored is None or not verified:` append `now` to the failures and raise `InvalidCredentials("invalid email or password")`. On success, remove the email from `self.failures`.',
      ] },
  },
};

export default lesson;
