import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p4-validation',
  title: 'Validating input at the API boundary',
  minutes: 16,
  summary:
    'Treat every request as hostile until proven otherwise: validate JSON payloads, collect useful field errors, and return 400 or 422 the way real APIs do.',
  blocks: [
    { kind: 'text', md: md`
      Rule one of backend work: **never trust input**. Your API is not only called by your own nice
      frontend - it is called by curl, scripts, buggy mobile apps and attackers. Anything can arrive:
      missing fields, wrong types, \`null\`, negative quantities, a 50 MB "name".

      Frontend validation is for **user experience**. Backend validation is for **correctness and
      security**. You need both, and only the backend one is guaranteed to run.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import json

        data = json.loads('{"age": "42", "admin": "false"}')
        print(type(data["age"]).__name__, bool(data["admin"]))
      `,
      options: ['int False', 'str True', 'str False', 'int True'],
      answer: 1,
      explain:
        '`json.loads` gives you exactly what the client sent: `"42"` is a string, and `"false"` is a non-empty string, which is **truthy**. Code like `if data["admin"]:` would make this user an admin. Parsing JSON is not validating it.' },
    { kind: 'text', md: md`
      ## Two ways a body can be wrong
      1. **Not parseable** - broken JSON, wrong content type. The server cannot even read it:
         **400 Bad Request**.
      2. **Parseable but invalid** - valid JSON with missing fields, wrong types or out-of-range values:
         **422 Unprocessable Content** (FastAPI's default). Some APIs use 400 for this too; pick one and be consistent.

      Business-rule clashes that need the database ("email already taken") are not shape problems:
      they are **409 Conflict**, checked later in the service layer.
    ` },
    { kind: 'mcq', q: 'Which pairing matches common practice (and FastAPI)?',
      options: [
        'Malformed JSON -> 400; valid JSON with an age of -5 -> 422',
        'Malformed JSON -> 500; valid JSON with an age of -5 -> 400',
        'Malformed JSON -> 422; valid JSON with an age of -5 -> 404',
        'Both -> 200 with `{"ok": false}` in the body',
      ],
      answer: 0,
      explain:
        'Unreadable body: 400. Readable but semantically invalid: 422. Never 500 - that says *your server* has a bug, triggers alerts and invites retries. And "200 with ok: false" hides failures from every client library, proxy and monitoring tool that relies on status codes.' },
    { kind: 'text', md: md`
      ## Report every problem, with a location
      Don't stop at the first error: a form wants to highlight **all** bad fields at once. Each error
      should say **where** (\`loc\`), **what** (\`msg\`) and a machine-readable **type**. This is the
      422 body FastAPI sends:
    ` },
    { kind: 'code', lang: 'json', code: md`
      {
        "detail": [
          {"type": "string_too_short", "loc": ["body", "username"],
           "msg": "String should have at least 3 characters",
           "input": "A", "ctx": {"min_length": 3}},
          {"type": "missing", "loc": ["body", "email"],
           "msg": "Field required", "input": {"username": "A"}}
        ]
      }
    ` },
    { kind: 'text', md: md`
      ## How pydantic expresses this
      In FastAPI you declare the expected shape **once**, as a class with type hints. Pydantic parses,
      converts, checks constraints and collects every error. (You'll install it on your Mac; it can't run here.)
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      from pydantic import BaseModel, ConfigDict, EmailStr, Field

      class UserCreate(BaseModel):
          model_config = ConfigDict(extra="forbid")

          username: str = Field(min_length=3, max_length=20,
                                pattern=r"^[a-z0-9_]+$")
          email: EmailStr     # pip install "pydantic[email]"
          password: str = Field(min_length=8, max_length=128)
          age: int | None = Field(default=None, ge=13, le=120)
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      from pydantic import ValidationError

      try:
          UserCreate.model_validate({"username": "A", "age": "x"})
      except ValidationError as e:
          for err in e.errors():
              print(err["loc"], err["msg"])

      # ('username',) String should have at least 3 characters
      # ('email',) Field required
      # ('password',) Field required
      # ('age',) Input should be a valid integer, unable to parse ...
    ` },
    { kind: 'text', md: md`
      Notice \`extra="forbid"\`. By default pydantic **ignores** unknown fields; forbidding them turns
      typos into errors and blocks **mass assignment**: a client sneaking \`"is_admin": true\` into a
      signup body. Also note pydantic's default "lax" mode converts \`"36"\` to \`36\` for an \`int\`
      field; use \`strict=True\` where that is not acceptable.
    ` },
    { kind: 'mcq', q: 'A handler does `user = User(**request_json)` where the `User` model also has an `is_admin` field. What is the risk?',
      code: md`
        class User(BaseModel):
            username: str
            email: str
            is_admin: bool = False
      `,
      lang: 'python',
      options: [
        'None: `is_admin` defaults to False',
        'Any client can send `"is_admin": true` and become an admin (mass assignment)',
        'pydantic will raise because `is_admin` is not in the request',
        'It only matters if the database has an `is_admin` column',
      ],
      answer: 1,
      explain:
        'The default only applies when the field is **missing**. A client who adds it gets to set it. Fix: a separate input model (`UserCreate`) that has no `is_admin` field at all, ideally with `extra="forbid"`. Input models describe what clients may send; internal models describe what you store.' },
    { kind: 'text', md: md`
      ## Building a validator by hand
      Under the hood a validator is the **accumulate-in-a-loop** pattern: walk the expected fields, check
      each value, append an error instead of raising, and only return clean data if the list is empty.

      One Python trap first. JSON \`true\` becomes Python \`True\`, and...
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print(isinstance(True, int), True + 1)
        print(type(True) is int)
      `,
      options: ['False 2\nFalse', 'True 2\nFalse', 'True 2\nTrue', 'False Error\nFalse'],
      answer: 1,
      explain:
        '`bool` is a **subclass** of `int` (`True == 1`), so `isinstance(True, int)` is True and an "age must be an int" check would accept `"age": true`. Check `isinstance(v, bool)` first, or use `type(v) is int`, which is exact.' },
    { kind: 'code', lang: 'python', code: md`
      def check_int(data, field, errors, minimum=None):
          value = data.get(field)
          if value is None:
              errors.append({"field": field, "msg": "field required"})
          elif type(value) is not int:     # rejects bool and float
              errors.append({"field": field, "msg": "must be an integer"})
          elif minimum is not None and value < minimum:
              errors.append({"field": field,
                             "msg": f"must be >= {minimum}"})

      errors = []
      check_int({"qty": True}, "qty", errors)
      check_int({"age": 9}, "age", errors, minimum=13)
      check_int({}, "page", errors)
      for e in errors:
          print(e)
    ` },
    { kind: 'text', md: md`
      ## Clean, then trust
      - **Normalize** after checking types: strip whitespace, lowercase emails, so \`" Ada@X.io"\` and
        \`"ada@x.io"\` are not two accounts.
      - **Allow-list** fields: build the clean dict from the fields you expect, never by copying the input.
      - **Limit sizes**: max lengths on strings and lists keep huge payloads out of your database and memory.
      - Validate at the **boundary** (where data enters), then pass clean typed data inward. Database
        constraints (NOT NULL, UNIQUE) are the last safety net, not the first.
    ` },
    { kind: 'mcq', q: 'Where should request validation primarily live?',
      options: [
        'Only in the frontend form, so the server stays fast',
        'At the API boundary, before data reaches business logic (with DB constraints as a last line of defense)',
        'Inside every function that touches the data, just in case',
        'Nowhere: let the database raise and return its error message to the client',
      ],
      answer: 1,
      explain:
        'Validate once at the edge, then the inner code can trust its inputs. Frontend checks can be bypassed with curl. Re-checking everywhere clutters code, and returning raw database errors leaks internals (table names, SQL) to attackers.' },
    { kind: 'fill', q: 'Type the status code FastAPI returns by default when a request body fails pydantic validation:',
      accept: ['422', '422 Unprocessable Content', '422 Unprocessable Entity'],
      explain: '422 Unprocessable Content (older docs call it "Unprocessable Entity"): the JSON was readable, but its contents broke the schema.' },
    { kind: 'exercise', id: 'p4-validation-ex', lang: 'python',
      prompt: md`
        Write \`validate_create_user(payload)\` for \`POST /users\`. Return a tuple \`(clean, errors)\`:
        \`errors\` is a list of \`{"field": ..., "msg": ...}\` dicts; \`clean\` is the normalized dict, or
        \`None\` if there are any errors.

        - \`payload\` not a dict: \`(None, [{"field": "body", "msg": ...}])\`.
        - Missing or \`null\` required field: msg must contain \`"required"\`.
        - \`username\` (required): a string; after \`strip().lower()\` it must be 3-20 chars of \`a-z\`, \`0-9\`, \`_\`.
        - \`email\` (required): a string; after \`strip().lower()\` it has exactly one \`@\`, a non-empty
          part before it, no spaces, and a \`.\` in the domain that is not its first or last character.
        - \`password\` (required): a string of 8-128 characters. Do **not** strip it.
        - \`age\` (optional): if present and not null, a real \`int\` (not bool, not float) from 13 to 120.
        - Any other field: error \`"unknown field"\`.

        At most one error per field. Order: username, email, password, age, then unknown fields sorted.
        \`clean\` has exactly the keys username, email, password, age (\`None\` if not given).
      `,
      starter: md`
        import re

        USERNAME_RE = re.compile(r"[a-z0-9_]{3,20}")


        def validate_create_user(payload):
            errors = []
            # check each field, append {"field": ..., "msg": ...}
            return payload, errors
      `,
      solution: md`
        import re

        USERNAME_RE = re.compile(r"[a-z0-9_]{3,20}")
        KNOWN = ("username", "email", "password", "age")


        def looks_like_email(s):
            local, _, domain = s.partition("@")
            return (bool(local) and "@" in s and "@" not in domain
                    and " " not in s and "." in domain[1:-1])


        def validate_create_user(payload):
            if not isinstance(payload, dict):
                return None, [{"field": "body", "msg": "must be a JSON object"}]
            errors = []

            def fail(field, msg):
                errors.append({"field": field, "msg": msg})

            def required_str(field):
                value = payload.get(field)
                if value is None:
                    fail(field, "field required")
                elif not isinstance(value, str):
                    fail(field, "must be a string")
                else:
                    return value
                return None

            username = required_str("username")
            if username is not None:
                username = username.strip().lower()
                if not USERNAME_RE.fullmatch(username):
                    fail("username", "3-20 characters: a-z, 0-9 or _")

            email = required_str("email")
            if email is not None:
                email = email.strip().lower()
                if not looks_like_email(email):
                    fail("email", "not a valid email address")

            password = required_str("password")
            if password is not None and not 8 <= len(password) <= 128:
                fail("password", "must be 8-128 characters")

            age = payload.get("age")
            if age is not None:
                if type(age) is not int:
                    fail("age", "must be an integer")
                elif not 13 <= age <= 120:
                    fail("age", "must be between 13 and 120")

            for name in sorted(set(payload) - set(KNOWN)):
                fail(name, "unknown field")

            if errors:
                return None, errors
            clean = {"username": username, "email": email,
                     "password": password, "age": age}
            return clean, errors
      `,
      tests: [
        { name: 'valid payload is normalized', code: md`
          clean, errors = validate_create_user({
              "username": " Ada_99 ", "email": " Ada@Example.COM ",
              "password": "correct horse", "age": 36})
          assert errors == [], errors
          assert clean == {"username": "ada_99", "email": "ada@example.com",
                           "password": "correct horse", "age": 36}, clean
        ` },
        { name: 'age is optional (missing or null)', code: md`
          base = {"username": "ada", "email": "a@x.io", "password": "12345678"}
          for p in (base, {**base, "age": None}):
              clean, errors = validate_create_user(p)
              assert errors == [], errors
              assert clean["age"] is None, clean
        ` },
        { name: 'empty object: three required errors, in order', code: md`
          clean, errors = validate_create_user({})
          assert clean is None
          assert [e["field"] for e in errors] == ["username", "email", "password"], errors
          assert all("required" in e["msg"] for e in errors), errors
        ` },
        { name: 'non-object body', code: md`
          for body in ([1, 2], "hi", None, 5):
              clean, errors = validate_create_user(body)
              assert clean is None
              assert [e["field"] for e in errors] == ["body"], (body, errors)
        ` },
        { name: 'wrong types are errors, not crashes', code: md`
          clean, errors = validate_create_user(
              {"username": 123, "email": ["a@x.io"], "password": 12345678})
          assert clean is None
          assert [e["field"] for e in errors] == ["username", "email", "password"], errors
        ` },
        { name: 'username rules', code: md`
          ok = {"email": "a@x.io", "password": "12345678"}
          for bad in ["ab", "a" * 21, "ada lovelace", "ada-l", "   "]:
              clean, errors = validate_create_user({**ok, "username": bad})
              assert [e["field"] for e in errors] == ["username"], (bad, errors)
          clean, errors = validate_create_user({**ok, "username": "ABC"})
          assert errors == [] and clean["username"] == "abc", errors
        ` },
        { name: 'email rules', code: md`
          ok = {"username": "ada", "password": "12345678"}
          bad_emails = ["ada", "ada@", "@x.io", "a@b@c.io", "ada@localhost",
                        "ada@x.", "ada@.io", "ada lovelace@x.io", ""]
          for bad in bad_emails:
              clean, errors = validate_create_user({**ok, "email": bad})
              assert [e["field"] for e in errors] == ["email"], (bad, errors)
        ` },
        { name: 'password length and not stripped', code: md`
          ok = {"username": "ada", "email": "a@x.io"}
          for bad in ["short", "x" * 129]:
              clean, errors = validate_create_user({**ok, "password": bad})
              assert [e["field"] for e in errors] == ["password"], errors
          clean, errors = validate_create_user({**ok, "password": "  pass word  "})
          assert errors == [] and clean["password"] == "  pass word  ", clean
        ` },
        { name: 'age must be a real int in range', code: md`
          ok = {"username": "ada", "email": "a@x.io", "password": "12345678"}
          for bad in [True, "36", 36.0, 12, 121]:
              clean, errors = validate_create_user({**ok, "age": bad})
              assert [e["field"] for e in errors] == ["age"], (bad, errors)
          for good in [13, 120]:
              clean, errors = validate_create_user({**ok, "age": good})
              assert errors == [], (good, errors)
        ` },
        { name: 'unknown fields are rejected (mass assignment)', code: md`
          p = {"username": "ada", "email": "a@x.io", "password": "12345678",
               "role": "owner", "is_admin": True}
          clean, errors = validate_create_user(p)
          assert clean is None
          assert [e["field"] for e in errors] == ["is_admin", "role"], errors
          assert all("unknown" in e["msg"] for e in errors), errors
        ` },
        { name: 'collects all errors at once, in order', code: md`
          p = {"username": "x", "email": "nope", "password": "123",
               "age": 5, "zz": 1}
          clean, errors = validate_create_user(p)
          fields = [e["field"] for e in errors]
          assert fields == ["username", "email", "password", "age", "zz"], fields
          for e in errors:
              assert set(e) == {"field", "msg"} and e["msg"], e
        ` },
        { name: 'does not modify the input', code: md`
          p = {"username": " Ada ", "email": "A@X.IO", "password": "12345678"}
          validate_create_user(p)
          assert p == {"username": " Ada ", "email": "A@X.IO", "password": "12345678"}, p
        ` },
      ],
      hints: [
        'Start with the non-dict guard, then handle one field at a time. A small helper for "required string" (None -> required, not str -> must be a string) removes a lot of repetition.',
        'Normalize with `.strip().lower()` *before* checking the username regex (`USERNAME_RE.fullmatch`) and the email rules. For age, `type(age) is not int` rejects bool and float in one go.',
        'For email, `local, _, domain = s.partition("@")`, then check `local`, that `domain` has no other "@", no spaces, and `"." in domain[1:-1]`. Unknown fields: `sorted(set(payload) - set(KNOWN))`.',
      ] },
  ],
  cards: [
    { front: '400 vs 422 for a bad request body?', back: '400: the body cannot be parsed (broken JSON). 422: it parses, but values break the schema (missing field, wrong type, out of range).' },
    { front: 'Why validate on the server if the frontend already does?', back: 'Anyone can call your API directly (curl, scripts, attackers). Frontend checks are UX; server checks are correctness and security.' },
    { front: 'What is mass assignment?', back: 'Copying request fields straight into a model, letting clients set fields they should not (e.g. is_admin). Fix: dedicated input models and forbidding extra fields.' },
    { front: 'Python gotcha when type-checking JSON numbers?', back: '`bool` is a subclass of `int`: `isinstance(True, int)` is True. Use `type(v) is int` or check bool first.' },
    { front: 'What should a validation error contain?', back: 'Every problem at once, each with a location (field path), a human message and ideally a machine-readable type.' },
    { front: 'Allow-list vs deny-list for input fields?', back: 'Allow-list: build clean data only from fields you expect. Deny-lists ("remove is_admin") miss whatever you forgot.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          vals = [1, True, 1.0, "1"]
          print([type(v) is int for v in vals])
          print([isinstance(v, int) for v in vals])
        `,
        options: [
          '[True, False, False, False]\n[True, True, False, False]',
          '[True, True, False, False]\n[True, True, False, False]',
          '[True, False, True, False]\n[True, True, True, False]',
          '[True, False, False, False]\n[True, False, False, False]',
        ],
        answer: 0,
        explain:
          '`type(v) is int` is exact, so only `1` passes. `isinstance` also accepts subclasses, and bool is a subclass of int. `1.0` is a float in both cases, and `"1"` is a string - JSON would never turn it into a number for you.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import json

          qty = json.loads('{"qty": NaN}')["qty"]
          if qty < 1 or qty > 100:
              print("rejected")
          else:
              print("accepted", qty)
        `,
        options: ['rejected', 'accepted nan', 'ValueError', 'accepted 0'],
        answer: 1,
        explain:
          'Python\'s `json` accepts `NaN` and `Infinity` even though they are not valid JSON. Every comparison with NaN is False, so a range check written as "reject if too small or too big" lets it through. Check `math.isfinite(qty)` (pydantic has `allow_inf_nan=False`).' },
      { kind: 'mcq', q: 'For `PATCH /users/7`, the client sends `{"bio": null}`. How should that differ from a body that has no `bio` key?',
        options: [
          'No difference: both mean "leave bio unchanged"',
          '`null` means "clear the bio"; a missing key means "leave it unchanged"',
          'Both should be rejected with 422',
          'A missing key means "clear the bio"',
        ],
        answer: 1,
        explain:
          'PATCH applies only the fields that were sent, so "not sent" and "sent as null" are different instructions. `dict.get` collapses them; check `"bio" in body` instead. Pydantic gives you this with `model_dump(exclude_unset=True)`.' },
      { kind: 'mcq', q: 'An endpoint accepts `?sort=<column>` and builds `ORDER BY {sort}` into SQL. What is the right validation?',
        options: [
          'Remove dangerous characters like `;` and `--` from `sort`',
          'Check `sort` against an allow-list such as `{"created_at", "due", "title"}` and reject anything else',
          'Limit `sort` to 20 characters',
          'Nothing: column names cannot be used for injection',
        ],
        answer: 1,
        explain:
          'Column names cannot be passed as query parameters, so an allow-list is the only robust defense. Deny-lists always miss something, and a length limit just makes the attack shorter.' },
      { kind: 'mcq', q: 'Why should signup normalize `" Ada@Example.com "` to `"ada@example.com"` before checking uniqueness?',
        options: [
          'Lowercase strings use less storage',
          'Otherwise the same person can register several accounts that differ only in case or spaces, and login lookups become inconsistent',
          'Uppercase letters are invalid in email addresses',
          'The database refuses uppercase text',
        ],
        answer: 1,
        explain:
          'Without normalization, a UNIQUE constraint sees "Ada@Example.com" and "ada@example.com" as different values. Normalize once at the boundary so storage and lookups agree. (Strictly, the part before @ can be case-sensitive, but virtually every real provider ignores case, so apps lowercase it.)' },
      { kind: 'mcq', q: 'Which 422 response is best?',
        options: [
          '`{"error": "Invalid input"}`',
          '`{"error": "psycopg2.errors.CheckViolation: new row for relation users violates check constraint users_age_check"}`',
          '`{"detail": [{"loc": ["body", "age"], "msg": "must be between 13 and 120", "type": "range"}]}`',
          'An empty body: the status code says it all',
        ],
        answer: 2,
        explain:
          'It tells the client exactly which field to fix and why, in a structured form a frontend can map to inputs. A vague message forces guessing; a raw database error leaks table names and your tech stack to attackers.' },
      { kind: 'fill', q: 'Complete the pydantic v2 call that validates a dict and returns a model instance: `UserCreate.______(data)`',
        accept: ['model_validate', 'model_validate(data)', 'UserCreate.model_validate(data)', 'UserCreate.model_validate'],
        explain: '`UserCreate.model_validate(data)` (pydantic v2; v1 used `parse_obj`). It raises `ValidationError` with every problem; `UserCreate(**data)` also works for plain keyword input.' },
    ],
    exercise: { kind: 'exercise', id: 'p4-validation-test', lang: 'python',
      prompt: md`
        Build a tiny schema-driven validator, like the core of pydantic. Write \`validate(schema, data)\`
        returning a list of \`{"loc": ..., "msg": ...}\` errors (empty if valid). \`data\` is a dict;
        \`schema\` maps field names to rule dicts:

        - \`"type"\`: one of \`str, int, float, bool, list, dict\`. \`int\` rejects bool and float;
          \`float\` accepts int or float (not bool); \`bool\` accepts only bool.
        - \`"required"\` (default \`True\`): missing or \`None\` -> \`"field required"\`; optional ones are skipped.
        - \`"choices"\`: the value must be in this list.
        - \`"min"\` / \`"max"\`: compare numbers by value, and str/list by length.
        - Numbers must be finite (reject NaN and infinity).
        - \`"schema"\` (with dict): validate the nested dict. \`"items"\` (with list): rules for every element.
        - Keys not in the schema: \`"unknown field"\`, after the schema fields, sorted.

        \`loc\` is a dotted path: \`"address.zip"\`, \`"tags.1"\`, \`"lines.0.qty"\`. Each value gets at most
        one error of its own (check type first, then finiteness, choices, min, max); nested values can add more.
      `,
      starter: md`
        def validate(schema, data):
            errors = []
            for name, rules in schema.items():
                if name not in data:
                    errors.append({"loc": name, "msg": "field required"})
            return errors
      `,
      solution: md`
        import math


        def type_ok(value, t):
            if isinstance(value, bool):
                return t is bool
            if t is float:
                return isinstance(value, (int, float))
            return isinstance(value, t)


        def check_value(rules, value, loc, errors):
            t = rules["type"]
            if not type_ok(value, t):
                errors.append({"loc": loc, "msg": f"expected {t.__name__}"})
                return
            if isinstance(value, float) and not math.isfinite(value):
                errors.append({"loc": loc, "msg": "must be finite"})
                return
            if "choices" in rules and value not in rules["choices"]:
                errors.append({"loc": loc, "msg": "not an allowed choice"})
                return
            size = len(value) if t in (str, list) else value
            if "min" in rules and size < rules["min"]:
                errors.append({"loc": loc, "msg": f"must be >= {rules['min']}"})
                return
            if "max" in rules and size > rules["max"]:
                errors.append({"loc": loc, "msg": f"must be <= {rules['max']}"})
                return
            if t is dict and "schema" in rules:
                errors.extend(validate(rules["schema"], value, loc))
            if t is list and "items" in rules:
                for i, item in enumerate(value):
                    check_value(rules["items"], item, f"{loc}.{i}", errors)


        def validate(schema, data, prefix=""):
            def at(name):
                return f"{prefix}.{name}" if prefix else str(name)

            errors = []
            for name, rules in schema.items():
                value = data.get(name)
                if value is None:
                    if rules.get("required", True):
                        errors.append({"loc": at(name), "msg": "field required"})
                    continue
                check_value(rules, value, at(name), errors)
            for name in sorted(set(data) - set(schema)):
                errors.append({"loc": at(name), "msg": "unknown field"})
            return errors
      `,
      tests: [
        { name: 'valid nested data has no errors', code: md`
          S = {
              "name": {"type": str, "min": 1, "max": 50},
              "price": {"type": float, "min": 0},
              "tags": {"type": list, "items": {"type": str}, "required": False},
              "address": {"type": dict, "schema": {"zip": {"type": str}}},
          }
          data = {"name": "Lamp", "price": 20, "tags": ["home"], "address": {"zip": "10115"}}
          assert validate(S, data) == [], validate(S, data)
        ` },
        { name: 'required vs optional, None counts as missing', code: md`
          S = {"a": {"type": int}, "b": {"type": int, "required": False}}
          assert validate(S, {"b": None}) == [{"loc": "a", "msg": "field required"}], validate(S, {"b": None})
          assert validate(S, {"a": 1}) == []
          assert [e["loc"] for e in validate(S, {"a": None})] == ["a"]
        ` },
        { name: 'type rules: bool is not int, int is fine for float', code: md`
          S = {"n": {"type": int}}
          for bad in [True, 1.5, "1"]:
              assert [e["loc"] for e in validate(S, {"n": bad})] == ["n"], bad
          F = {"x": {"type": float}}
          assert validate(F, {"x": 3}) == []
          assert [e["loc"] for e in validate(F, {"x": False})] == ["x"]
          B = {"flag": {"type": bool}}
          assert validate(B, {"flag": False}) == []
          assert [e["loc"] for e in validate(B, {"flag": 0})] == ["flag"]
        ` },
        { name: 'min/max: numbers by value, str and list by length', code: md`
          S = {"q": {"type": int, "min": 1, "max": 10},
               "s": {"type": str, "min": 2, "max": 3},
               "l": {"type": list, "max": 2}}
          assert validate(S, {"q": 10, "s": "ab", "l": [1, 2]}) == []
          errs = validate(S, {"q": 0, "s": "abcd", "l": [1, 2, 3]})
          assert [e["loc"] for e in errs] == ["q", "s", "l"], errs
        ` },
        { name: 'choices', code: md`
          S = {"status": {"type": str, "choices": ["open", "done"]}}
          assert validate(S, {"status": "done"}) == []
          assert [e["loc"] for e in validate(S, {"status": "DONE"})] == ["status"]
        ` },
        { name: 'NaN and infinity are rejected', code: md`
          S = {"x": {"type": float, "min": 0, "max": 10}}
          for bad in [float("nan"), float("inf"), float("-inf")]:
              assert [e["loc"] for e in validate(S, {"x": bad})] == ["x"], bad
        ` },
        { name: 'nested dict errors use dotted locations', code: md`
          S = {"address": {"type": dict, "schema": {
                  "zip": {"type": str, "min": 5, "max": 5},
                  "city": {"type": str}}}}
          errs = validate(S, {"address": {"zip": "123"}})
          assert [e["loc"] for e in errs] == ["address.zip", "address.city"], errs
          errs = validate(S, {"address": "Berlin"})
          assert [e["loc"] for e in errs] == ["address"], errs
        ` },
        { name: 'list items are checked with their index', code: md`
          S = {"tags": {"type": list, "items": {"type": str, "max": 5}}}
          errs = validate(S, {"tags": ["ok", 7, "toolong"]})
          assert [e["loc"] for e in errs] == ["tags.1", "tags.2"], errs
        ` },
        { name: 'list of objects: lines.0.qty', code: md`
          S = {"lines": {"type": list, "min": 1, "items": {"type": dict, "schema": {
                  "sku": {"type": str}, "qty": {"type": int, "min": 1}}}}}
          errs = validate(S, {"lines": [{"sku": "A", "qty": 0}, {"sku": "B", "qty": 2, "x": 1}]})
          assert [e["loc"] for e in errs] == ["lines.0.qty", "lines.1.x"], errs
          assert [e["loc"] for e in validate(S, {"lines": []})] == ["lines"]
        ` },
        { name: 'unknown fields come last, sorted', code: md`
          S = {"a": {"type": int}}
          errs = validate(S, {"z": 1, "b": 2})
          assert errs == [{"loc": "a", "msg": "field required"},
                          {"loc": "b", "msg": "unknown field"},
                          {"loc": "z", "msg": "unknown field"}], errs
        ` },
        { name: 'one error per value: a type error stops further checks', code: md`
          S = {"q": {"type": int, "min": 5, "choices": [5, 6]}}
          errs = validate(S, {"q": "x"})
          assert len(errs) == 1 and errs[0]["loc"] == "q", errs
        ` },
      ],
      hints: [
        'Split the work: `validate(schema, data, prefix="")` handles required/unknown fields for one dict; a helper `check_value(rules, value, loc, errors)` checks a single value. Nested dicts call `validate` again; lists call `check_value` per item.',
        'Write a `type_ok(value, t)` helper: if the value is a bool, it is only OK when `t is bool`; for float accept `(int, float)`; otherwise `isinstance(value, t)`.',
        'Build locations with `f"{prefix}.{name}" if prefix else name`. After each failed check, `return` so a value gets at most one error. `size = len(value) if t in (str, list) else value`.',
      ] },
  },
};

export default lesson;
