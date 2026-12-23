// Oxidian sync server 0.3.2. Built from Project Oxidian; don't edit by hand.
// ../packages/protocol/src/limits.ts
var LIMITS = {
  liveBatchMs: 50,
  awarenessMs: 50,
  markEveryMs: 30000,
  noteLogMs: 30000,
  noteFirstLogMs: 2000,
  offlinePollMs: 1e4,
  transfersDesktop: 4,
  transfersMobile: 2,
  transferBytes: 32 * 1024 * 1024,
  chunkMin: 512 * 1024,
  chunkAvg: 2 * 1024 * 1024,
  chunkMax: 16 * 1024 * 1024,
  missingBatch: 1000,
  commitBatch: 200,
  changesPage: 500,
  ticketMs: 60000,
  sessionMs: 10 * 60000,
  clockSkewMs: 5 * 60000,
  holdMs: 30000,
  noteHoldChoices: [30000, 5000, 0],
  newFileHoldMs: 1000,
  loosenQuietMs: 30000,
  conflictsPerFileDay: 3,
  conflictsPerPass: 20,
  conflictsInVault: 200,
  messageMax: 1024 * 1024,
  updatePartMax: 512 * 1024,
  segmentTarget: 256 * 1024,
  segmentSplitAt: 512 * 1024,
  segmentHardCap: 1024 * 1024,
  noteLiveMax: 16 * 1024 * 1024,
  noteTextsBatch: 500,
  noteTextsBytes: 4 * 1024 * 1024,
  noteTextsNoteMax: 2 * 1024 * 1024,
  noteMemoryBudget: 32 * 1024 * 1024,
  compactEvery: 200,
  inviteMs: 24 * 3600000,
  personInviteMs: 7 * 24 * 3600000,
  batchMs: 1000,
  nameMax: 80,
  demandDays: 7,
  demandDaysMax: 90,
  joinFoldersMax: 500,
  joinChoicesMax: 5000,
  joinFilesMax: 20000,
  chunkBundleMax: 32,
  chunkBundleBytes: 16 * 1024 * 1024,
  deleteBrakeShare: 0.5,
  deleteBrakeMin: 20
};
// ../packages/protocol/src/errors.ts
var ERROR_MESSAGES = {
  "bad-request": "The request was malformed.",
  unauthorized: "This device is not signed in.",
  revoked: "This device was removed from the vault.",
  "outdated-client": "Update Oxidian to keep syncing.",
  conflict: "Someone changed this file first.",
  forbidden: "You are not allowed to do that.",
  "not-found": "That file or vault does not exist.",
  "old-epoch": "This note was rebuilt; reloading it.",
  "too-large": "That is larger than the server accepts in one piece.",
  "missing-chunks": "Some parts of the file were not uploaded yet.",
  "bad-hash": "The uploaded data did not match its hash.",
  "invite-used": "That invite has already been used or has expired.",
  "already-set-up": "This vault has already been set up.",
  "path-taken": "Another file already has that path.",
  "plugin-too-old": "This vault's copy of Oxidian is too old to take choices made while installing.",
  changed: "That changed on another device since you last saw it.",
  "rate-limited": "The server is over its request limit (on Cloudflare's free plan, about 100,000 a day). Sync carries on when the limit resets.",
  "server-error": "The server had a problem. Sync tries again shortly.",
  network: "Couldn't reach the server."
};

class SyncError extends Error {
  code;
  status;
  detail;
  constructor(code, status = statusFor(code), detail) {
    super(ERROR_MESSAGES[code]);
    this.code = code;
    this.status = status;
    this.detail = detail;
  }
}
function statusFor(code) {
  switch (code) {
    case "unauthorized":
      return 401;
    case "revoked":
    case "forbidden":
      return 403;
    case "not-found":
      return 404;
    case "conflict":
    case "changed":
    case "path-taken":
    case "already-set-up":
    case "invite-used":
    case "plugin-too-old":
      return 409;
    case "too-large":
      return 413;
    case "outdated-client":
      return 426;
    case "rate-limited":
      return 429;
    case "server-error":
      return 500;
    case "network":
      return 0;
    default:
      return 400;
  }
}
function isErrorCode(value) {
  return typeof value === "string" && value in ERROR_MESSAGES;
}
// ../packages/protocol/src/types.ts
var LEVEL_ORDER = { hidden: 0, read: 1, edit: 2 };
var stricter = (a, b) => LEVEL_ORDER[a] <= LEVEL_ORDER[b] ? a : b;
var EMPTY_FACTS = { properties: {}, tags: [], links: [], embeds: [], hasCode: false };
// ../packages/protocol/src/encoding.ts
var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var BASE64_PIECE = 3 * 8192;
function toBase64(bytes) {
  const pieces = [];
  for (let i = 0;i < bytes.length; i += BASE64_PIECE) {
    pieces.push(btoa(String.fromCharCode.apply(null, bytes.subarray(i, i + BASE64_PIECE))));
  }
  return pieces.join("");
}
var LOOKUP = new Int16Array(128).fill(-1);
for (let i = 0;i < B64.length; i++)
  LOOKUP[B64.charCodeAt(i)] = i;
LOOKUP[45] = 62;
LOOKUP[95] = 63;
function fromBase64(text) {
  const clean = text.replace(/[=\s]/g, "");
  const out = new Uint8Array(Math.floor(clean.length * 3 / 4));
  let bits = 0;
  let value = 0;
  let o = 0;
  for (let i = 0;i < clean.length; i++) {
    const v = LOOKUP[clean.charCodeAt(i)] ?? -1;
    if (v < 0)
      throw new Error("bad base64");
    value = value << 6 | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[o++] = value >> bits & 255;
    }
  }
  return out.subarray(0, o);
}
var toBase64Url = (bytes) => toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var utf8 = {
  encode: (text) => new TextEncoder().encode(text),
  decode: (bytes) => new TextDecoder().decode(bytes)
};
function toHex(bytes) {
  let out = "";
  for (const b of bytes)
    out += b.toString(16).padStart(2, "0");
  return out;
}
function randomId(bytes = 16) {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}
// ../node_modules/.bun/valibot@1.6.0+7524df1edfed9f02/node_modules/valibot/dist/index.mjs
var store$4;
var DEFAULT_CONFIG = {
  lang: undefined,
  message: undefined,
  abortEarly: undefined,
  abortPipeEarly: undefined
};
// @__NO_SIDE_EFFECTS__
function getGlobalConfig(config$1) {
  if (!config$1 && !store$4)
    return DEFAULT_CONFIG;
  return {
    lang: config$1?.lang ?? store$4?.lang,
    message: config$1?.message,
    abortEarly: config$1?.abortEarly ?? store$4?.abortEarly,
    abortPipeEarly: config$1?.abortPipeEarly ?? store$4?.abortPipeEarly
  };
}
var store$3;
// @__NO_SIDE_EFFECTS__
function getGlobalMessage(lang) {
  return store$3?.get(lang);
}
var store$2;
// @__NO_SIDE_EFFECTS__
function getSchemaMessage(lang) {
  return store$2?.get(lang);
}
var store$1;
// @__NO_SIDE_EFFECTS__
function getSpecificMessage(reference, lang) {
  return store$1?.get(reference)?.get(lang);
}
// @__NO_SIDE_EFFECTS__
function _stringify(input) {
  const type = typeof input;
  if (type === "string")
    return `"${input}"`;
  if (type === "number" || type === "bigint" || type === "boolean")
    return `${input}`;
  if (type === "object" || type === "function")
    return (input && Object.getPrototypeOf(input)?.constructor?.name) ?? "null";
  return type;
}
function _addIssue(context, label, dataset, config$1, other) {
  const input = other && "input" in other ? other.input : dataset.value;
  const expected = other?.expected ?? context.expects ?? null;
  const received = other?.received ?? /* @__PURE__ */ _stringify(input);
  const issue = {
    kind: context.kind,
    type: context.type,
    input,
    expected,
    received,
    message: `Invalid ${label}: ${expected ? `Expected ${expected} but r` : "R"}eceived ${received}`,
    requirement: context.requirement,
    path: other?.path,
    issues: other?.issues,
    lang: config$1.lang,
    abortEarly: config$1.abortEarly,
    abortPipeEarly: config$1.abortPipeEarly
  };
  const isSchema = context.kind === "schema";
  const message$1 = other?.message ?? context.message ?? /* @__PURE__ */ getSpecificMessage(context.reference, issue.lang) ?? (isSchema ? /* @__PURE__ */ getSchemaMessage(issue.lang) : null) ?? config$1.message ?? /* @__PURE__ */ getGlobalMessage(issue.lang);
  if (message$1 !== undefined)
    issue.message = typeof message$1 === "function" ? message$1(issue) : message$1;
  if (isSchema)
    dataset.typed = false;
  if (dataset.issues)
    dataset.issues.push(issue);
  else
    dataset.issues = [issue];
}
// @__NO_SIDE_EFFECTS__
function _isSameValueZero(value1, value2) {
  return value1 === value2 || Number.isNaN(value1) && Number.isNaN(value2);
}
// @__NO_SIDE_EFFECTS__
function _isValidObjectKey(object$1, key) {
  return Object.prototype.hasOwnProperty.call(object$1, key) && key !== "__proto__" && key !== "prototype" && key !== "constructor";
}
// @__NO_SIDE_EFFECTS__
function _joinExpects(values$1, separator) {
  const list = [...new Set(values$1)];
  if (list.length > 1)
    return `(${list.join(` ${separator} `)})`;
  return list[0] ?? "never";
}
function _standardSchema(schema) {
  schema["~standard"] = {
    version: 1,
    vendor: "valibot",
    validate: (value$1) => schema["~run"]({ value: value$1 }, /* @__PURE__ */ getGlobalConfig())
  };
  return schema;
}
// @__NO_SIDE_EFFECTS__
function check(requirement, message$1) {
  return {
    kind: "validation",
    type: "check",
    reference: check,
    async: false,
    expects: null,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !this.requirement(dataset.value))
        _addIssue(this, "input", dataset, config$1);
      return dataset;
    }
  };
}
// @__NO_SIDE_EFFECTS__
function integer(message$1) {
  return {
    kind: "validation",
    type: "integer",
    reference: integer,
    async: false,
    expects: null,
    requirement: Number.isInteger,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !this.requirement(dataset.value))
        _addIssue(this, "integer", dataset, config$1);
      return dataset;
    }
  };
}
// @__NO_SIDE_EFFECTS__
function maxLength(requirement, message$1) {
  return {
    kind: "validation",
    type: "max_length",
    reference: maxLength,
    async: false,
    expects: `<=${requirement}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && dataset.value.length > this.requirement)
        _addIssue(this, "length", dataset, config$1, { received: `${dataset.value.length}` });
      return dataset;
    }
  };
}
// @__NO_SIDE_EFFECTS__
function maxValue(requirement, message$1) {
  return {
    kind: "validation",
    type: "max_value",
    reference: maxValue,
    async: false,
    expects: `<=${requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement)}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !(dataset.value <= this.requirement))
        _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
      return dataset;
    }
  };
}
// @__NO_SIDE_EFFECTS__
function minLength(requirement, message$1) {
  return {
    kind: "validation",
    type: "min_length",
    reference: minLength,
    async: false,
    expects: `>=${requirement}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && dataset.value.length < this.requirement)
        _addIssue(this, "length", dataset, config$1, { received: `${dataset.value.length}` });
      return dataset;
    }
  };
}
// @__NO_SIDE_EFFECTS__
function minValue(requirement, message$1) {
  return {
    kind: "validation",
    type: "min_value",
    reference: minValue,
    async: false,
    expects: `>=${requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement)}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !(dataset.value >= this.requirement))
        _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
      return dataset;
    }
  };
}
// @__NO_SIDE_EFFECTS__
function regex(requirement, message$1) {
  return {
    kind: "validation",
    type: "regex",
    reference: regex,
    async: false,
    expects: `${requirement}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !this.requirement.test(dataset.value))
        _addIssue(this, "format", dataset, config$1);
      return dataset;
    }
  };
}
// @__NO_SIDE_EFFECTS__
function trim() {
  return {
    kind: "transformation",
    type: "trim",
    reference: trim,
    async: false,
    "~run"(dataset) {
      dataset.value = dataset.value.trim();
      return dataset;
    }
  };
}
var ABORT_EARLY_CONFIG = { abortEarly: true };
// @__NO_SIDE_EFFECTS__
function getFallback(schema, dataset, config$1) {
  return typeof schema.fallback === "function" ? schema.fallback(dataset, config$1) : schema.fallback;
}
// @__NO_SIDE_EFFECTS__
function getDefault(schema, dataset, config$1) {
  return typeof schema.default === "function" ? schema.default(dataset, config$1) : schema.default;
}
// @__NO_SIDE_EFFECTS__
function array(item, message$1) {
  return _standardSchema({
    kind: "schema",
    type: "array",
    reference: array,
    expects: "Array",
    async: false,
    item,
    message: message$1,
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (Array.isArray(input)) {
        dataset.typed = true;
        dataset.value = [];
        for (let key = 0;key < input.length; key++) {
          const value$1 = input[key];
          const itemDataset = this.item["~run"]({ value: value$1 }, config$1);
          if (itemDataset.issues) {
            const pathItem = {
              type: "array",
              origin: "value",
              input,
              key,
              value: value$1
            };
            for (const issue of itemDataset.issues) {
              if (issue.path)
                issue.path.unshift(pathItem);
              else
                issue.path = [pathItem];
              dataset.issues?.push(issue);
            }
            if (!dataset.issues)
              dataset.issues = itemDataset.issues;
            if (config$1.abortEarly) {
              dataset.typed = false;
              break;
            }
          }
          if (!itemDataset.typed)
            dataset.typed = false;
          dataset.value.push(itemDataset.value);
        }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function boolean(message$1) {
  return _standardSchema({
    kind: "schema",
    type: "boolean",
    reference: boolean,
    expects: "boolean",
    async: false,
    message: message$1,
    "~run"(dataset, config$1) {
      if (typeof dataset.value === "boolean")
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function literal(literal_, message$1) {
  return _standardSchema({
    kind: "schema",
    type: "literal",
    reference: literal,
    expects: /* @__PURE__ */ _stringify(literal_),
    async: false,
    literal: literal_,
    message: message$1,
    "~run"(dataset, config$1) {
      if (/* @__PURE__ */ _isSameValueZero(dataset.value, this.literal))
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function looseObject(entries$1, message$1) {
  return _standardSchema({
    kind: "schema",
    type: "loose_object",
    reference: looseObject,
    expects: "Object",
    async: false,
    entries: entries$1,
    message: message$1,
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        dataset.typed = true;
        dataset.value = {};
        for (const key in this.entries) {
          const valueSchema = this.entries[key];
          const isKeyPresent = key in input;
          if (isKeyPresent || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== undefined) {
            const value$1 = isKeyPresent ? input[key] : /* @__PURE__ */ getDefault(valueSchema);
            const valueDataset = valueSchema["~run"]({ value: value$1 }, config$1);
            if (valueDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "value",
                input,
                key,
                value: value$1
              };
              for (const issue of valueDataset.issues) {
                if (issue.path)
                  issue.path.unshift(pathItem);
                else
                  issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = valueDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            if (!valueDataset.typed)
              dataset.typed = false;
            dataset.value[key] = valueDataset.value;
          } else if (valueSchema.fallback !== undefined)
            dataset.value[key] = /* @__PURE__ */ getFallback(valueSchema);
          else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
            _addIssue(this, "key", dataset, config$1, {
              input: undefined,
              expected: `"${key}"`,
              path: [{
                type: "object",
                origin: "key",
                input,
                key,
                value: input[key]
              }]
            });
            if (config$1.abortEarly)
              break;
          }
        }
        if (!dataset.issues || !config$1.abortEarly) {
          for (const key in input)
            if (/* @__PURE__ */ _isValidObjectKey(input, key) && !Object.prototype.hasOwnProperty.call(this.entries, key))
              dataset.value[key] = input[key];
        }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function null_(message$1) {
  return _standardSchema({
    kind: "schema",
    type: "null",
    reference: null_,
    expects: "null",
    async: false,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.value === null)
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function nullable(wrapped, default_) {
  return _standardSchema({
    kind: "schema",
    type: "nullable",
    reference: nullable,
    expects: `(${wrapped.expects} | null)`,
    async: false,
    wrapped,
    default: default_,
    "~run"(dataset, config$1) {
      if (dataset.value === null) {
        if (this.default !== undefined)
          dataset.value = /* @__PURE__ */ getDefault(this, dataset, config$1);
        if (dataset.value === null) {
          dataset.typed = true;
          return dataset;
        }
      }
      return this.wrapped["~run"](dataset, config$1);
    }
  });
}
// @__NO_SIDE_EFFECTS__
function number(message$1) {
  return _standardSchema({
    kind: "schema",
    type: "number",
    reference: number,
    expects: "number",
    async: false,
    message: message$1,
    "~run"(dataset, config$1) {
      if (typeof dataset.value === "number" && !isNaN(dataset.value))
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function object(entries$1, message$1) {
  return _standardSchema({
    kind: "schema",
    type: "object",
    reference: object,
    expects: "Object",
    async: false,
    entries: entries$1,
    message: message$1,
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        dataset.typed = true;
        dataset.value = {};
        for (const key in this.entries) {
          const valueSchema = this.entries[key];
          const isKeyPresent = key in input;
          if (isKeyPresent || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== undefined) {
            const value$1 = isKeyPresent ? input[key] : /* @__PURE__ */ getDefault(valueSchema);
            const valueDataset = valueSchema["~run"]({ value: value$1 }, config$1);
            if (valueDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "value",
                input,
                key,
                value: value$1
              };
              for (const issue of valueDataset.issues) {
                if (issue.path)
                  issue.path.unshift(pathItem);
                else
                  issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = valueDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            if (!valueDataset.typed)
              dataset.typed = false;
            dataset.value[key] = valueDataset.value;
          } else if (valueSchema.fallback !== undefined)
            dataset.value[key] = /* @__PURE__ */ getFallback(valueSchema);
          else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
            _addIssue(this, "key", dataset, config$1, {
              input: undefined,
              expected: `"${key}"`,
              path: [{
                type: "object",
                origin: "key",
                input,
                key,
                value: input[key]
              }]
            });
            if (config$1.abortEarly)
              break;
          }
        }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function optional(wrapped, default_) {
  return _standardSchema({
    kind: "schema",
    type: "optional",
    reference: optional,
    expects: `(${wrapped.expects} | undefined)`,
    async: false,
    wrapped,
    default: default_,
    "~run"(dataset, config$1) {
      if (dataset.value === undefined) {
        if (this.default !== undefined)
          dataset.value = /* @__PURE__ */ getDefault(this, dataset, config$1);
        if (dataset.value === undefined) {
          dataset.typed = true;
          return dataset;
        }
      }
      return this.wrapped["~run"](dataset, config$1);
    }
  });
}
// @__NO_SIDE_EFFECTS__
function picklist(options, message$1) {
  return _standardSchema({
    kind: "schema",
    type: "picklist",
    reference: picklist,
    expects: /* @__PURE__ */ _joinExpects(options.map(_stringify), "|"),
    async: false,
    options,
    message: message$1,
    "~run"(dataset, config$1) {
      if (this.options.includes(dataset.value))
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function record(key, value$1, message$1) {
  return _standardSchema({
    kind: "schema",
    type: "record",
    reference: record,
    expects: "Object",
    async: false,
    key,
    value: value$1,
    message: message$1,
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        dataset.typed = true;
        dataset.value = {};
        for (const entryKey in input)
          if (/* @__PURE__ */ _isValidObjectKey(input, entryKey)) {
            const entryValue = input[entryKey];
            const keyDataset = this.key["~run"]({ value: entryKey }, config$1);
            if (keyDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "key",
                input,
                key: entryKey,
                value: entryValue
              };
              for (const issue of keyDataset.issues) {
                issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = keyDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            const valueDataset = this.value["~run"]({ value: entryValue }, config$1);
            if (valueDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "value",
                input,
                key: entryKey,
                value: entryValue
              };
              for (const issue of valueDataset.issues) {
                if (issue.path)
                  issue.path.unshift(pathItem);
                else
                  issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = valueDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            if (!keyDataset.typed || !valueDataset.typed)
              dataset.typed = false;
            if (keyDataset.typed)
              dataset.value[keyDataset.value] = valueDataset.value;
          }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function string(message$1) {
  return _standardSchema({
    kind: "schema",
    type: "string",
    reference: string,
    expects: "string",
    async: false,
    message: message$1,
    "~run"(dataset, config$1) {
      if (typeof dataset.value === "string")
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function _subIssues(datasets) {
  let issues;
  if (datasets)
    for (const dataset of datasets)
      if (issues)
        for (const issue of dataset.issues)
          issues.push(issue);
      else
        issues = dataset.issues;
  return issues;
}
// @__NO_SIDE_EFFECTS__
function union(options, message$1) {
  return _standardSchema({
    kind: "schema",
    type: "union",
    reference: union,
    expects: /* @__PURE__ */ _joinExpects(options.map((option) => option.expects), "|"),
    async: false,
    options,
    message: message$1,
    "~run"(dataset, config$1) {
      let validDataset;
      let typedDatasets;
      let untypedDatasets;
      for (const schema of this.options) {
        const optionDataset = schema["~run"]({ value: dataset.value }, config$1);
        if (optionDataset.typed)
          if (optionDataset.issues)
            if (typedDatasets)
              typedDatasets.push(optionDataset);
            else
              typedDatasets = [optionDataset];
          else {
            validDataset = optionDataset;
            break;
          }
        else if (untypedDatasets)
          untypedDatasets.push(optionDataset);
        else
          untypedDatasets = [optionDataset];
      }
      if (validDataset)
        return validDataset;
      if (typedDatasets) {
        if (typedDatasets.length === 1)
          return typedDatasets[0];
        _addIssue(this, "type", dataset, config$1, { issues: /* @__PURE__ */ _subIssues(typedDatasets) });
        dataset.typed = true;
      } else if (untypedDatasets?.length === 1)
        return untypedDatasets[0];
      else
        _addIssue(this, "type", dataset, config$1, { issues: /* @__PURE__ */ _subIssues(untypedDatasets) });
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function unknown() {
  return _standardSchema({
    kind: "schema",
    type: "unknown",
    reference: unknown,
    expects: "unknown",
    async: false,
    "~run"(dataset) {
      dataset.typed = true;
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function variant(key, options, message$1) {
  return _standardSchema({
    kind: "schema",
    type: "variant",
    reference: variant,
    expects: "Object",
    async: false,
    key,
    options,
    message: message$1,
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        let outputDataset;
        let maxDiscriminatorPriority = 0;
        let invalidDiscriminatorKey = this.key;
        let expectedDiscriminators = [];
        const parseOptions = (variant$1, allKeys) => {
          for (const schema of variant$1.options) {
            if (schema.type === "variant")
              parseOptions(schema, new Set(allKeys).add(schema.key));
            else {
              let keysAreValid = true;
              let currentPriority = 0;
              for (const currentKey of allKeys) {
                const discriminatorSchema = schema.entries[currentKey];
                if (currentKey in input ? discriminatorSchema["~run"]({
                  typed: false,
                  value: input[currentKey]
                }, ABORT_EARLY_CONFIG).issues : discriminatorSchema.type !== "exact_optional" && discriminatorSchema.type !== "optional" && discriminatorSchema.type !== "nullish") {
                  keysAreValid = false;
                  if (invalidDiscriminatorKey !== currentKey && (maxDiscriminatorPriority < currentPriority || maxDiscriminatorPriority === currentPriority && (currentKey in input) && !(invalidDiscriminatorKey in input))) {
                    maxDiscriminatorPriority = currentPriority;
                    invalidDiscriminatorKey = currentKey;
                    expectedDiscriminators = [];
                  }
                  if (invalidDiscriminatorKey === currentKey)
                    expectedDiscriminators.push(schema.entries[currentKey].expects);
                  break;
                }
                currentPriority++;
              }
              if (keysAreValid) {
                const optionDataset = schema["~run"]({ value: input }, config$1);
                if (!outputDataset || !outputDataset.typed && optionDataset.typed)
                  outputDataset = optionDataset;
              }
            }
            if (outputDataset && !outputDataset.issues)
              break;
          }
        };
        parseOptions(this, new Set([this.key]));
        if (outputDataset)
          return outputDataset;
        _addIssue(this, "type", dataset, config$1, {
          input: input[invalidDiscriminatorKey],
          expected: /* @__PURE__ */ _joinExpects(expectedDiscriminators, "|"),
          path: [{
            type: "object",
            origin: "value",
            input,
            key: invalidDiscriminatorKey,
            value: input[invalidDiscriminatorKey]
          }]
        });
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function pipe(...pipe$1) {
  return _standardSchema({
    ...pipe$1[0],
    pipe: pipe$1,
    "~run"(dataset, config$1) {
      for (const item of pipe$1)
        if (item.kind !== "metadata") {
          if (dataset.issues && (item.kind === "schema" || item.kind === "transformation")) {
            dataset.typed = false;
            break;
          }
          if (!dataset.issues || !config$1.abortEarly && !config$1.abortPipeEarly)
            dataset = item["~run"](dataset, config$1);
        }
      return dataset;
    }
  });
}
// @__NO_SIDE_EFFECTS__
function safeParse(schema, input, config$1) {
  const dataset = schema["~run"]({ value: input }, /* @__PURE__ */ getGlobalConfig(config$1));
  return {
    typed: dataset.typed,
    success: !dataset.issues,
    output: dataset.value,
    issues: dataset.issues
  };
}

// ../packages/protocol/src/schemas.ts
var id = pipe(string(), regex(/^[A-Za-z0-9_-]{1,64}$/));
var hash = pipe(string(), regex(/^[0-9a-f]{64}$/));
var b64 = pipe(string(), regex(/^[A-Za-z0-9+/=]*$/));
var segKey = pipe(string(), regex(/^[A-Za-z0-9_-]{1,64}(~\d{1,9})?$/));
var path = pipe(string(), minLength(1), maxLength(1024), check((p) => !p.startsWith("/") && !p.split("/").some((s) => s === "" || s === "." || s === ".."), "bad path"));
var name = pipe(string(), trim(), minLength(1), maxLength(LIMITS.nameMax));
var count = pipe(number(), integer(), minValue(0));
var ChunkRefSchema = object({ hash, size: count });
var SetupRequest = object({
  setupKey: optional(string()),
  claimCode: optional(string()),
  personName: name,
  deviceName: name,
  publicKey: b64
});
var ClaimRequest = object({
  code: string(),
  personName: optional(name),
  deviceName: name,
  publicKey: b64,
  phone: optional(boolean())
});
var InviteRequest = object({
  kind: picklist(["person", "device", "widget"]),
  admin: optional(boolean()),
  folders: optional(pipe(array(pipe(string(), minLength(1), maxLength(500))), minLength(1), maxLength(20))),
  personId: optional(id),
  vaultName: optional(pipe(string(), minLength(1), maxLength(120))),
  stepUp: optional(object({ at: count, signature: pipe(string(), regex(/^[A-Za-z0-9_-]{1,128}$/)) }))
});
var StepUpKeyRequest = object({ publicKey: pipe(string(), regex(/^[A-Za-z0-9_-]{1,256}$/)) });
var CancelInviteRequest = object({ code: pipe(string(), minLength(1), maxLength(64)) });
var SessionRequest = object({
  deviceId: id,
  at: count,
  signature: b64,
  build: optional(pipe(string(), maxLength(40)))
});
var ColorRequest = object({ color: pipe(string(), regex(/^#[0-9a-fA-F]{6}$/)) });
var NoteHoldRequest = object({ ms: picklist(LIMITS.noteHoldChoices) });
var MissingRequest = object({
  hashes: pipe(array(hash), maxLength(LIMITS.missingBatch))
});
var ChunkBundleRequest = object({
  hashes: pipe(array(hash), minLength(1), maxLength(LIMITS.chunkBundleMax))
});
var CommitOpSchema = variant("op", [
  object({
    op: literal("put"),
    path,
    fileId: optional(id),
    base: nullable(count),
    hash,
    size: count,
    mtime: count,
    chunks: array(ChunkRefSchema)
  }),
  object({
    op: literal("note"),
    path,
    update: b64,
    mtime: count,
    segments: optional(pipe(array(b64), minLength(2), maxLength(200))),
    madeEmpty: optional(boolean())
  }),
  object({ op: literal("delete"), fileId: id, base: count }),
  object({ op: literal("rename"), fileId: id, to: path, base: count }),
  object({ op: literal("folder"), from: path, to: path })
]);
var CommitRequest = object({
  ops: pipe(array(CommitOpSchema), minLength(1), maxLength(LIMITS.commitBatch)),
  marker: optional(count),
  markAfter: optional(boolean())
});
var NoteUpdateRequest = object({ update: b64 });
var LayoutRequest = object({
  base: count,
  replace: pipe(array(segKey), minLength(1), maxLength(20)),
  svs: pipe(array(b64), minLength(1), maxLength(20)),
  segments: pipe(array(b64), minLength(1), maxLength(40))
});
var MarkRequest = object({ n: count });
var AutoUpdateRequest = object({ on: boolean() });
var RemovePersonRequest = object({ personId: id });
var RevokeDeviceRequest = object({ deviceId: id });
var SeenRequest = object({ id: pipe(number(), integer(), minValue(0)) });
var RuleSchema = object({
  id: optional(pipe(string(), maxLength(64)), ""),
  filter: union([pipe(string(), maxLength(4000)), record(string(), unknown())]),
  who: union([literal("everyone"), pipe(array(id), maxLength(500))]),
  level: picklist(["hidden", "read", "edit"])
});
var RulesRequest = object({ rules: pipe(array(RuleSchema), maxLength(200)) });
var NoteHeadsRequest = object({ ids: pipe(array(id), minLength(1), maxLength(200)) });
var NoteTextsRequest = object({ ids: pipe(array(id), minLength(1), maxLength(LIMITS.noteTextsBatch)) });
var PathSettingRequest = object({
  kind: picklist(["file", "folder"]),
  target: union([id, path]),
  level: nullable(literal("hidden"))
});
var SubscriptionSchema = object({
  id,
  filter: union([pipe(string(), minLength(1), maxLength(4000)), record(string(), unknown())]),
  props: optional(pipe(array(pipe(string(), maxLength(200))), maxLength(50))),
  text: optional(boolean()),
  textHash: optional(boolean()),
  sort: optional(object({ prop: pipe(string(), maxLength(200)), desc: optional(boolean()) })),
  limit: optional(pipe(number(), integer(), minValue(1), maxValue(500))),
  zoneOffset: optional(pipe(number(), integer(), minValue(-840), maxValue(840))),
  zone: optional(pipe(string(), maxLength(64), regex(/^[A-Za-z0-9_+\-/]+$/))),
  locationProps: optional(pipe(array(pipe(string(), minLength(1), maxLength(200))), maxLength(10))),
  lenient: optional(boolean()),
  base: optional(pipe(path, check((p) => p.toLowerCase().endsWith(".base"), "not a .base file")))
});
var SubscribeRequest = object({ sub: SubscriptionSchema });
var PushTokenRequest = object({ token: nullable(pipe(string(), minLength(1), maxLength(4096))) });
var cmdId = optional(pipe(string(), minLength(1), maxLength(64)));
var propName = pipe(string(), minLength(1), maxLength(200));
var propText = pipe(string(), maxLength(2000));
var propList = pipe(array(propText), maxLength(200));
var itemsByProp = pipe(record(propName, propList), check((r) => Object.keys(r).length <= 50, "too many properties"));
var PropValue = union([propText, number(), boolean(), propList, null_()]);
var day = pipe(string(), regex(/^\d{4}-\d{2}-\d{2}$/));
var WidgetCommandSchema = variant("t", [
  object({ t: literal("toggle-task"), id: cmdId, fileId: id, n: count, done: boolean(), expect: optional(pipe(string(), maxLength(2000))) }),
  object({ t: literal("add-task"), id: cmdId, fileId: id, text: pipe(string(), minLength(1), maxLength(2000)) }),
  pipe(object({
    t: literal("add-note"),
    id: cmdId,
    folder: pipe(string(), maxLength(500)),
    name: optional(pipe(string(), minLength(1), maxLength(200))),
    title: optional(pipe(string(), maxLength(200))),
    properties: optional(record(propName, union([propText, number(), boolean(), propList]))),
    body: optional(pipe(string(), maxLength(64 * 1024)))
  }), check((c) => c.name !== undefined || c.title !== undefined, "add-note needs a name or a title")),
  object({
    t: literal("set-properties"),
    id: cmdId,
    fileId: id,
    set: optional(pipe(record(propName, PropValue), check((r) => Object.keys(r).length <= 50, "too many properties"))),
    remove: optional(pipe(array(propName), maxLength(50))),
    add: optional(itemsByProp),
    drop: optional(itemsByProp),
    expect: optional(pipe(record(propName, unknown()), check((r) => Object.keys(r).length <= 50, "too many properties")))
  }),
  object({ t: literal("delete-note"), id: cmdId, fileId: id }),
  object({
    t: literal("ink"),
    id: cmdId,
    day,
    height: optional(pipe(number(), minValue(1), maxValue(1e5))),
    add: optional(pipe(array(looseObject({ id: pipe(string(), minLength(1), maxLength(64)), type: literal("stroke") })), maxLength(2000))),
    remove: optional(pipe(array(pipe(string(), minLength(1), maxLength(64))), maxLength(2000)))
  })
]);
var WidgetRequest = object({ cmd: WidgetCommandSchema });
var ReminderStatusRequest = object({ on: boolean(), plannedUntil: nullable(pipe(number(), integer(), minValue(0))) });
var ClientMessage = variant("t", [
  object({ t: literal("hello"), v: number() }),
  object({ t: literal("open"), file: id, sv: b64, svs: optional(record(segKey, b64)), presence: optional(literal(true)) }),
  object({ t: literal("close"), file: id, left: optional(boolean()) }),
  object({ t: literal("mark"), n: count }),
  object({ t: literal("subscribe"), sub: SubscriptionSchema }),
  object({ t: literal("unsubscribe"), id })
]);
function parse(schema, value) {
  const result = safeParse(schema, value);
  return result.success ? result.output : null;
}
// ../packages/protocol/src/answers.ts
var SubscriptionItemSchema = object({
  fileId: string(),
  path: string(),
  mtime: number(),
  props: record(string(), unknown()),
  text: optional(string()),
  textHash: optional(string()),
  linkedLocation: optional(object({ address: string(), coordinates: nullable(object({ lat: number(), lng: number() })) }))
});
var SubscriptionAnswerSchema = object({
  id: string(),
  version: number(),
  items: array(SubscriptionItemSchema),
  cursor: optional(string()),
  since: optional(number()),
  removed: optional(array(string())),
  skipped: optional(array(string())),
  unread: optional(pipe(number(), integer(), minValue(0)))
});
var CommandResultSchema = object({ fileId: string() });
var AddNoteResultSchema = object({ fileId: string(), path: string() });
var InkResultSchema = object({ fileId: nullable(string()), path: string(), deleted: boolean() });
var FindNotesAnswerSchema = object({
  notes: array(object({ fileId: string(), path: string(), basename: string() })),
  more: boolean(),
  next: optional(string())
});
var DeviceAnswerSchema = object({
  deviceId: string(),
  personId: string(),
  personName: optional(string()),
  name: string(),
  kind: picklist(["full", "widget"]),
  folders: nullable(array(string()))
});
var NoteTextsAnswerSchema = object({
  notes: array(object({
    fileId: string(),
    version: number(),
    utf8: string()
  })),
  missing: array(string()),
  large: array(string()),
  later: array(string())
});
var ReminderStatusAnswerSchema = object({
  phones: array(object({ deviceId: string(), name: string(), on: boolean(), plannedUntil: nullable(number()), at: number() }))
});
var ErrorAnswerSchema = object({
  error: picklist(Object.keys(ERROR_MESSAGES)),
  current: optional(record(string(), unknown()))
});
// ../packages/protocol/src/frames.ts
var FRAME = { update: 1, awareness: 2, updates: 3 };
function encodeFrame(frame) {
  const id = new TextEncoder().encode(frame.file);
  if (id.length > 255)
    throw new Error("file id too long");
  const out = new Uint8Array(2 + id.length + frame.payload.length);
  out[0] = frame.type;
  out[1] = id.length;
  out.set(id, 2);
  out.set(frame.payload, 2 + id.length);
  return out;
}
function decodeFrame(data) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (bytes.length < 2)
    return null;
  const type = bytes[0];
  if (type !== FRAME.update && type !== FRAME.awareness && type !== FRAME.updates)
    return null;
  const len = bytes[1];
  if (bytes.length < 2 + len)
    return null;
  const file = new TextDecoder().decode(bytes.subarray(2, 2 + len));
  return { type, file, payload: bytes.slice(2 + len) };
}
function decodeUpdates(payload) {
  const dec = new TextDecoder;
  const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  const parts = [];
  let at = 0;
  while (at < payload.length) {
    const len = payload[at++];
    if (at + len + 4 > payload.length)
      return null;
    const key = dec.decode(payload.subarray(at, at + len));
    at += len;
    const size = view.getUint32(at);
    at += 4;
    if (at + size > payload.length)
      return null;
    parts.push([key, payload.slice(at, at + size)]);
    at += size;
  }
  return parts.length ? parts : null;
}
// ../packages/protocol/src/auth.ts
function sessionChallenge(vault, device, at) {
  return new TextEncoder().encode(`oxidian/session/v1/${vault}/${device}/${at}`);
}
async function verifyEd25519(publicKeyB64, message, signatureB64) {
  try {
    const key = await crypto.subtle.importKey("raw", fromBase64(publicKeyB64), { name: "Ed25519" }, false, ["verify"]);
    return await crypto.subtle.verify({ name: "Ed25519" }, key, fromBase64(signatureB64), message);
  } catch {
    return false;
  }
}
// ../packages/protocol/src/relay.ts
var RELAY_WINDOW_MS = 5 * 60000;
async function hmac(key, message) {
  const k = await crypto.subtle.importKey("raw", utf8.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", k, utf8.encode(message))));
}
var relaySignature = (key, body) => hmac(key, body);
// ../packages/protocol/src/join.ts
var JOIN_FILE = ".oxidian/join.json";
var NETWORK_STALE_MS = 6 * 60 * 60 * 1000;
var MOBILE_MB = 1e6;
var MOBILE_DATA_DEFAULTS = {
  v: 1,
  changedAt: 0,
  home: { maxFileBytes: 25 * MOBILE_MB, bytesPerHour: 200 * MOBILE_MB, waitAboveFiles: 100 },
  roaming: { maxFileBytes: "never", bytesPerHour: 0, waitAboveFiles: 0 }
};
var MOBILE_SIZE_STOPS = ["never", ...[1, 5, 10, 25, 50, 100, 250].map((mb) => mb * MOBILE_MB), "always"];
var MOBILE_HOUR_STOPS = [...[0, 50, 100, 200, 500, 1000].map((mb) => mb * MOBILE_MB), "unlimited"];
var VAULT = /^[A-Za-z0-9-][A-Za-z0-9_-]{0,63}$/;
var CODE = /^[A-Za-z0-9_-]{8,64}$/;
var cleanServer = (server) => {
  const s = server.trim().replace(/\/+$/, "");
  try {
    const url = new URL(s);
    if (url.protocol !== "https:" && url.protocol !== "http:" || url.pathname !== "/" || url.search || url.hash)
      return null;
    return url.origin;
  } catch {
    return null;
  }
};
function joinTarget(server, vault, code) {
  const origin = cleanServer(server);
  return origin && VAULT.test(vault) && CODE.test(code) ? { server: origin, vault, code } : null;
}
var joinUrl = (t) => `${t.server}/join/${encodeURIComponent(t.vault)}/${encodeURIComponent(t.code)}`;
function installerFileName(t) {
  const url = new URL(t.server);
  return `Oxidian setup ~${url.protocol.slice(0, -1)}~${url.host.replace(":", "+")}~${t.vault}~${t.code}.exe`;
}
function appJoinLink(t, vaultName) {
  return `oxidian://join?${new URLSearchParams({ s: t.server, v: t.vault, c: t.code, n: vaultName })}`;
}
function vaultFolderName(name) {
  const tidy = name.replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().replace(/^\.+/, "");
  const cleaned = Array.from(tidy).slice(0, 80).join("").replace(/[. ]+$/, "");
  return !cleaned || /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(cleaned) ? "Vault" : cleaned;
}
// ../packages/protocol/src/awareness.ts
var AWARENESS_FIELDS = { place: "place", draft: "draft", motion: "motion" };
var IN_HAND_FIELDS = [AWARENESS_FIELDS.draft];

class Reader {
  bytes;
  at = 0;
  constructor(bytes) {
    this.bytes = bytes;
  }
  uint() {
    let n = 0;
    let scale = 1;
    for (;; ) {
      if (this.at >= this.bytes.length)
        throw new RangeError("awareness update ends early");
      const b = this.bytes[this.at++];
      n += (b & 127) * scale;
      if (b < 128)
        return n;
      scale *= 128;
      if (scale > 2 ** 53)
        throw new RangeError("awareness number too long");
    }
  }
  text() {
    const length = this.uint();
    if (this.at + length > this.bytes.length)
      throw new RangeError("awareness update ends early");
    const out = new TextDecoder("utf-8", { fatal: true }).decode(this.bytes.subarray(this.at, this.at + length));
    this.at += length;
    return out;
  }
}
function uint(out, n) {
  while (n > 127) {
    out.push(128 | n % 128);
    n = Math.floor(n / 128);
  }
  out.push(n);
}
function withoutFields(payload, fields) {
  try {
    const reader = new Reader(payload);
    const out = [];
    const count = reader.uint();
    uint(out, count);
    let changed = false;
    for (let i = 0;i < count; i++) {
      uint(out, reader.uint());
      uint(out, reader.uint());
      let json = reader.text();
      const state = JSON.parse(json);
      if (state && typeof state === "object" && !Array.isArray(state) && fields.some((f) => f in state)) {
        const kept = Object.fromEntries(Object.entries(state).filter(([key]) => !fields.includes(key)));
        json = JSON.stringify(kept);
        changed = true;
      }
      const bytes = new TextEncoder().encode(json);
      uint(out, bytes.length);
      for (const b of bytes)
        out.push(b);
    }
    if (reader.at !== payload.length)
      return null;
    return changed ? new Uint8Array(out) : payload;
  } catch (e) {
    if (e instanceof RangeError || e instanceof SyntaxError || e instanceof TypeError)
      return null;
    throw e;
  }
}

// ../packages/protocol/src/index.ts
var PROTOCOL_VERSION = 1;
var OXIDIAN_PLUGIN_ID = "project-oxidian";
var PING = "ping";
var PONG = "pong";
var SERVER_VERSION = "0.3.2";
var JOIN_CHOICES_PLUGIN = "0.1.1";
function olderVersion(a, b) {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0;i < 3; i++)
    if ((x[i] ?? 0) !== (y[i] ?? 0))
      return (x[i] ?? 0) < (y[i] ?? 0);
  return false;
}
var BUILD = /^\d{1,9}(\.\d{1,9}){0,2}$/;
function buildAtLeast(build, min) {
  return !!build && BUILD.test(build) && !olderVersion(build, min);
}
var isBuild = (text) => BUILD.test(text);
var SERVER_REPO = "Refzlund/project-oxidian-server";
var DEPLOY_URL = `https://deploy.workers.cloudflare.com/?url=https://github.com/${SERVER_REPO}`;
var INSTALLER_ASSET = "oxidian-setup.exe";
var COMPANION_REPO = "Refzlund/oxidian-companion";
var COMPANION_APK_URL = `https://github.com/${COMPANION_REPO}/releases/latest/download/oxidian-companion.apk`;

// ../packages/content/src/chunker.ts
var DEFAULT_CHUNKING = { min: LIMITS.chunkMin, avg: LIMITS.chunkAvg, max: LIMITS.chunkMax };
var GEAR = (() => {
  const table = new Uint32Array(256);
  let s = 2654435769;
  for (let i = 0;i < 256; i++) {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    table[i] = s;
  }
  return table;
})();
// ../packages/content/src/hash.ts
async function sha256(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return toHex(new Uint8Array(digest));
}
async function contentHash(chunks) {
  return sha256(new TextEncoder().encode(chunks.map((c) => c.hash).join(`
`)));
}
// ../packages/comments/src/lines.ts
var lineTypes = ["thread", "message", "resolve", "reopen"];
var typeSet = new Set(lineTypes);

// ../packages/content/src/merge.ts
function splitLines(text) {
  if (text === "")
    return [];
  return text.split(/(?<=\n)/);
}
function matchLines(a, b, maxEdits = 4000) {
  const result = new Int32Array(a.length).fill(-1);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) {
    result[start] = start;
    start++;
  }
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
    result[endA] = endB;
  }
  const n = endA - start;
  const m = endB - start;
  if (n === 0 || m === 0)
    return result;
  const max = Math.min(n + m, maxEdits);
  const offset = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace = [];
  let found = -1;
  for (let d = 0;d <= max && found < 0; d++) {
    trace.push(v.slice());
    for (let k = -d;k <= d; k += 2) {
      let x = k === -d || k !== d && v[offset + k - 1] < v[offset + k + 1] ? v[offset + k + 1] : v[offset + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[start + x] === b[start + y]) {
        x++;
        y++;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
  }
  if (found < 0)
    return null;
  let x = n;
  let y = m;
  for (let d = found;d > 0; d--) {
    const prev = trace[d];
    const k = x - y;
    const prevK = k === -d || k !== d && prev[offset + k - 1] < prev[offset + k + 1] ? k + 1 : k - 1;
    const prevX = prev[offset + prevK];
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      x--;
      y--;
      result[start + x] = start + y;
    }
    x = prevX;
    y = prevY;
  }
  while (x > 0 && y > 0) {
    x--;
    y--;
    result[start + x] = start + y;
  }
  return result;
}
// ../packages/metadata/src/state.ts
var LIMIT = 4096;
var FM_SIZE_MAX = 64 << 10;
var CANVAS_MAX = 64 << 20;
var newInline = () => ({
  m: "text",
  ws: true,
  esc: false,
  ticks: 0,
  codeLen: 0,
  pct: false,
  lt: 0,
  bang: false,
  br: 0,
  md: 0,
  rb: false,
  dollar: false,
  mws: false,
  embed: false,
  buf: "",
  part: 0,
  ext: false,
  depth: 0,
  noAlt: false,
  noMath: false
});
var newLine = () => ({ ls: true, lead: 0, fch: "", run: 0, blank: true });
var newState = () => ({
  v: 2,
  start: true,
  failed: null,
  hi: "",
  cr: false,
  probe: null,
  fm: null,
  line: newLine(),
  fence: null,
  inl: newInline(),
  alt: null,
  canvas: null
});
function deepFreeze(o) {
  if (o && typeof o === "object") {
    for (const v of Object.values(o))
      deepFreeze(v);
    Object.freeze(o);
  }
  return o;
}
var START = deepFreeze(newState());
function isWs(c) {
  if (c === " " || c === "\t" || c === `
`)
    return true;
  return c > "" ? /^\s$/u.test(c) : c === "\f" || c === "\v" || c === "\r";
}
var TAG_RE = /^[\p{L}\p{N}\p{M}_\-/]+$/u;
function isTagChar(c) {
  if (c.length === 1 && c < "") {
    return c >= "a" && c <= "z" || c >= "A" && c <= "Z" || c >= "0" && c <= "9" || c === "_" || c === "-" || c === "/";
  }
  return TAG_RE.test(c);
}
var validTag = (t) => t.length > 0 && /[^0-9]/.test(t);
var SCHEME_PREFIX = /^([A-Za-z][A-Za-z0-9+.-]+):/;
function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
function resolveTarget(raw, markdown) {
  const m = SCHEME_PREFIX.exec(raw);
  if (m) {
    if (m[1].toLowerCase() !== "obsidian")
      return null;
    const q = raw.indexOf("?");
    if (q < 0)
      return null;
    for (const pair of raw.slice(q + 1).split("&")) {
      const eq = pair.indexOf("=");
      if (eq > 0 && pair.slice(0, eq) === "file") {
        const file = safeDecode(pair.slice(eq + 1));
        const h = file.indexOf("#");
        const t = (h >= 0 ? file.slice(0, h) : file).trim();
        return t || null;
      }
    }
    return null;
  }
  let t = raw;
  if (markdown) {
    const h = t.indexOf("#");
    if (h >= 0)
      t = t.slice(0, h);
    t = safeDecode(t);
  }
  t = t.trim();
  return t || null;
}
function externalScheme(buf) {
  const b = buf.replace(/^\s*<?/, "");
  return /^[A-Za-z][A-Za-z0-9+.-]+$/.test(b) && b.toLowerCase() !== "obsidian";
}
// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/identity.js
var ALIAS = Symbol.for("yaml.alias");
var DOC = Symbol.for("yaml.document");
var MAP = Symbol.for("yaml.map");
var PAIR = Symbol.for("yaml.pair");
var SCALAR = Symbol.for("yaml.scalar");
var SEQ = Symbol.for("yaml.seq");
var NODE_TYPE = Symbol.for("yaml.node.type");
var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
function isCollection(node) {
  if (node && typeof node === "object")
    switch (node[NODE_TYPE]) {
      case MAP:
      case SEQ:
        return true;
    }
  return false;
}
function isNode(node) {
  if (node && typeof node === "object")
    switch (node[NODE_TYPE]) {
      case ALIAS:
      case MAP:
      case SCALAR:
      case SEQ:
        return true;
    }
  return false;
}
var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/visit.js
var BREAK = /* @__PURE__ */ Symbol("break visit");
var SKIP = /* @__PURE__ */ Symbol("skip children");
var REMOVE = /* @__PURE__ */ Symbol("remove node");
function visit(node, visitor) {
  const visitor_ = initVisitor(visitor);
  if (isDocument(node)) {
    const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
    if (cd === REMOVE)
      node.contents = null;
  } else
    visit_(null, node, visitor_, Object.freeze([]));
}
visit.BREAK = BREAK;
visit.SKIP = SKIP;
visit.REMOVE = REMOVE;
function visit_(key, node, visitor, path) {
  const ctrl = callVisitor(key, node, visitor, path);
  if (isNode(ctrl) || isPair(ctrl)) {
    replaceNode(key, path, ctrl);
    return visit_(key, ctrl, visitor, path);
  }
  if (typeof ctrl !== "symbol") {
    if (isCollection(node)) {
      path = Object.freeze(path.concat(node));
      for (let i = 0;i < node.items.length; ++i) {
        const ci = visit_(i, node.items[i], visitor, path);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK)
          return BREAK;
        else if (ci === REMOVE) {
          node.items.splice(i, 1);
          i -= 1;
        }
      }
    } else if (isPair(node)) {
      path = Object.freeze(path.concat(node));
      const ck = visit_("key", node.key, visitor, path);
      if (ck === BREAK)
        return BREAK;
      else if (ck === REMOVE)
        node.key = null;
      const cv = visit_("value", node.value, visitor, path);
      if (cv === BREAK)
        return BREAK;
      else if (cv === REMOVE)
        node.value = null;
    }
  }
  return ctrl;
}
async function visitAsync(node, visitor) {
  const visitor_ = initVisitor(visitor);
  if (isDocument(node)) {
    const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
    if (cd === REMOVE)
      node.contents = null;
  } else
    await visitAsync_(null, node, visitor_, Object.freeze([]));
}
visitAsync.BREAK = BREAK;
visitAsync.SKIP = SKIP;
visitAsync.REMOVE = REMOVE;
async function visitAsync_(key, node, visitor, path) {
  const ctrl = await callVisitor(key, node, visitor, path);
  if (isNode(ctrl) || isPair(ctrl)) {
    replaceNode(key, path, ctrl);
    return visitAsync_(key, ctrl, visitor, path);
  }
  if (typeof ctrl !== "symbol") {
    if (isCollection(node)) {
      path = Object.freeze(path.concat(node));
      for (let i = 0;i < node.items.length; ++i) {
        const ci = await visitAsync_(i, node.items[i], visitor, path);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK)
          return BREAK;
        else if (ci === REMOVE) {
          node.items.splice(i, 1);
          i -= 1;
        }
      }
    } else if (isPair(node)) {
      path = Object.freeze(path.concat(node));
      const ck = await visitAsync_("key", node.key, visitor, path);
      if (ck === BREAK)
        return BREAK;
      else if (ck === REMOVE)
        node.key = null;
      const cv = await visitAsync_("value", node.value, visitor, path);
      if (cv === BREAK)
        return BREAK;
      else if (cv === REMOVE)
        node.value = null;
    }
  }
  return ctrl;
}
function initVisitor(visitor) {
  if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
    return Object.assign({
      Alias: visitor.Node,
      Map: visitor.Node,
      Scalar: visitor.Node,
      Seq: visitor.Node
    }, visitor.Value && {
      Map: visitor.Value,
      Scalar: visitor.Value,
      Seq: visitor.Value
    }, visitor.Collection && {
      Map: visitor.Collection,
      Seq: visitor.Collection
    }, visitor);
  }
  return visitor;
}
function callVisitor(key, node, visitor, path) {
  if (typeof visitor === "function")
    return visitor(key, node, path);
  if (isMap(node))
    return visitor.Map?.(key, node, path);
  if (isSeq(node))
    return visitor.Seq?.(key, node, path);
  if (isPair(node))
    return visitor.Pair?.(key, node, path);
  if (isScalar(node))
    return visitor.Scalar?.(key, node, path);
  if (isAlias(node))
    return visitor.Alias?.(key, node, path);
  return;
}
function replaceNode(key, path, node) {
  const parent = path[path.length - 1];
  if (isCollection(parent)) {
    parent.items[key] = node;
  } else if (isPair(parent)) {
    if (key === "key")
      parent.key = node;
    else
      parent.value = node;
  } else if (isDocument(parent)) {
    parent.contents = node;
  } else {
    const pt = isAlias(parent) ? "alias" : "scalar";
    throw new Error(`Cannot replace node with ${pt} parent`);
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/doc/directives.js
var escapeChars = {
  "!": "%21",
  ",": "%2C",
  "[": "%5B",
  "]": "%5D",
  "{": "%7B",
  "}": "%7D"
};
var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);

class Directives {
  constructor(yaml, tags) {
    this.docStart = null;
    this.docEnd = false;
    this.yaml = Object.assign({}, Directives.defaultYaml, yaml);
    this.tags = Object.assign({}, Directives.defaultTags, tags);
  }
  clone() {
    const copy = new Directives(this.yaml, this.tags);
    copy.docStart = this.docStart;
    return copy;
  }
  atDocument() {
    const res = new Directives(this.yaml, this.tags);
    switch (this.yaml.version) {
      case "1.1":
        this.atNextDocument = true;
        break;
      case "1.2":
        this.atNextDocument = false;
        this.yaml = {
          explicit: Directives.defaultYaml.explicit,
          version: "1.2"
        };
        this.tags = Object.assign({}, Directives.defaultTags);
        break;
    }
    return res;
  }
  add(line, onError) {
    if (this.atNextDocument) {
      this.yaml = { explicit: Directives.defaultYaml.explicit, version: "1.1" };
      this.tags = Object.assign({}, Directives.defaultTags);
      this.atNextDocument = false;
    }
    const parts = line.trim().split(/[ \t]+/);
    const name = parts.shift();
    switch (name) {
      case "%TAG": {
        if (parts.length !== 2) {
          onError(0, "%TAG directive should contain exactly two parts");
          if (parts.length < 2)
            return false;
        }
        const [handle, prefix] = parts;
        this.tags[handle] = prefix;
        return true;
      }
      case "%YAML": {
        this.yaml.explicit = true;
        if (parts.length !== 1) {
          onError(0, "%YAML directive should contain exactly one part");
          return false;
        }
        const [version] = parts;
        if (version === "1.1" || version === "1.2") {
          this.yaml.version = version;
          return true;
        } else {
          const isValid = /^\d+\.\d+$/.test(version);
          onError(6, `Unsupported YAML version ${version}`, isValid);
          return false;
        }
      }
      default:
        onError(0, `Unknown directive ${name}`, true);
        return false;
    }
  }
  tagName(source, onError) {
    if (source === "!")
      return "!";
    if (source[0] !== "!") {
      onError(`Not a valid tag: ${source}`);
      return null;
    }
    if (source[1] === "<") {
      const verbatim = source.slice(2, -1);
      if (verbatim === "!" || verbatim === "!!") {
        onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
        return null;
      }
      if (source[source.length - 1] !== ">")
        onError("Verbatim tags must end with a >");
      return verbatim;
    }
    const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
    if (!suffix)
      onError(`The ${source} tag has no suffix`);
    const prefix = this.tags[handle];
    if (prefix) {
      try {
        return prefix + decodeURIComponent(suffix);
      } catch (error) {
        onError(String(error));
        return null;
      }
    }
    if (handle === "!")
      return source;
    onError(`Could not resolve tag: ${source}`);
    return null;
  }
  tagString(tag) {
    for (const [handle, prefix] of Object.entries(this.tags)) {
      if (tag.startsWith(prefix))
        return handle + escapeTagName(tag.substring(prefix.length));
    }
    return tag[0] === "!" ? tag : `!<${tag}>`;
  }
  toString(doc) {
    const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
    const tagEntries = Object.entries(this.tags);
    let tagNames;
    if (doc && tagEntries.length > 0 && isNode(doc.contents)) {
      const tags = {};
      visit(doc.contents, (_key, node) => {
        if (isNode(node) && node.tag)
          tags[node.tag] = true;
      });
      tagNames = Object.keys(tags);
    } else
      tagNames = [];
    for (const [handle, prefix] of tagEntries) {
      if (handle === "!!" && prefix === "tag:yaml.org,2002:")
        continue;
      if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
        lines.push(`%TAG ${handle} ${prefix}`);
    }
    return lines.join(`
`);
  }
}
Directives.defaultYaml = { explicit: false, version: "1.2" };
Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/doc/anchors.js
function anchorIsValid(anchor) {
  if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
    const sa = JSON.stringify(anchor);
    const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
    throw new Error(msg);
  }
  return true;
}
function anchorNames(root) {
  const anchors = new Set;
  visit(root, {
    Value(_key, node) {
      if (node.anchor)
        anchors.add(node.anchor);
    }
  });
  return anchors;
}
function findNewAnchor(prefix, exclude) {
  for (let i = 1;; ++i) {
    const name = `${prefix}${i}`;
    if (!exclude.has(name))
      return name;
  }
}
function createNodeAnchors(doc, prefix) {
  const aliasObjects = [];
  const sourceObjects = new Map;
  let prevAnchors = null;
  return {
    onAnchor: (source) => {
      aliasObjects.push(source);
      prevAnchors ?? (prevAnchors = anchorNames(doc));
      const anchor = findNewAnchor(prefix, prevAnchors);
      prevAnchors.add(anchor);
      return anchor;
    },
    setAnchors: () => {
      for (const source of aliasObjects) {
        const ref = sourceObjects.get(source);
        if (typeof ref === "object" && ref.anchor && (isScalar(ref.node) || isCollection(ref.node))) {
          ref.node.anchor = ref.anchor;
        } else {
          const error = new Error("Failed to resolve repeated object (this should not happen)");
          error.source = source;
          throw error;
        }
      }
    },
    sourceObjects
  };
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/doc/applyReviver.js
function applyReviver(reviver, obj, key, val) {
  if (val && typeof val === "object") {
    if (Array.isArray(val)) {
      for (let i = 0, len = val.length;i < len; ++i) {
        const v0 = val[i];
        const v1 = applyReviver(reviver, val, String(i), v0);
        if (v1 === undefined)
          delete val[i];
        else if (v1 !== v0)
          val[i] = v1;
      }
    } else if (val instanceof Map) {
      for (const k of Array.from(val.keys())) {
        const v0 = val.get(k);
        const v1 = applyReviver(reviver, val, k, v0);
        if (v1 === undefined)
          val.delete(k);
        else if (v1 !== v0)
          val.set(k, v1);
      }
    } else if (val instanceof Set) {
      for (const v0 of Array.from(val)) {
        const v1 = applyReviver(reviver, val, v0, v0);
        if (v1 === undefined)
          val.delete(v0);
        else if (v1 !== v0) {
          val.delete(v0);
          val.add(v1);
        }
      }
    } else {
      for (const [k, v0] of Object.entries(val)) {
        const v1 = applyReviver(reviver, val, k, v0);
        if (v1 === undefined)
          delete val[k];
        else if (v1 !== v0)
          val[k] = v1;
      }
    }
  }
  return reviver.call(obj, key, val);
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/toJS.js
function toJS(value, arg, ctx) {
  if (Array.isArray(value))
    return value.map((v, i) => toJS(v, String(i), ctx));
  if (value && typeof value.toJSON === "function") {
    if (!ctx || !hasAnchor(value))
      return value.toJSON(arg, ctx);
    const data = { aliasCount: 0, count: 1, res: undefined };
    ctx.anchors.set(value, data);
    ctx.onCreate = (res) => {
      data.res = res;
      delete ctx.onCreate;
    };
    const res = value.toJSON(arg, ctx);
    if (ctx.onCreate)
      ctx.onCreate(res);
    return res;
  }
  if (typeof value === "bigint" && !ctx?.keep)
    return Number(value);
  return value;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Node.js
class NodeBase {
  constructor(type) {
    Object.defineProperty(this, NODE_TYPE, { value: type });
  }
  clone() {
    const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
    if (!isDocument(doc))
      throw new TypeError("A document argument is required");
    const ctx = {
      anchors: new Map,
      doc,
      keep: true,
      mapAsMap: mapAsMap === true,
      mapKeyWarned: false,
      maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
    };
    const res = toJS(this, "", ctx);
    if (typeof onAnchor === "function")
      for (const { count, res } of ctx.anchors.values())
        onAnchor(res, count);
    return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Alias.js
class Alias extends NodeBase {
  constructor(source) {
    super(ALIAS);
    this.source = source;
    Object.defineProperty(this, "tag", {
      set() {
        throw new Error("Alias nodes cannot have tags");
      }
    });
  }
  resolve(doc, ctx) {
    if (ctx?.maxAliasCount === 0)
      throw new ReferenceError("Alias resolution is disabled");
    let nodes;
    if (ctx?.aliasResolveCache) {
      nodes = ctx.aliasResolveCache;
    } else {
      nodes = [];
      visit(doc, {
        Node: (_key, node) => {
          if (isAlias(node) || hasAnchor(node))
            nodes.push(node);
        }
      });
      if (ctx)
        ctx.aliasResolveCache = nodes;
    }
    let found = undefined;
    for (const node of nodes) {
      if (node === this)
        break;
      if (node.anchor === this.source)
        found = node;
    }
    if (found && ctx) {
      const { anchors, doc, maxAliasCount } = ctx;
      let data = anchors.get(found);
      if (!data) {
        toJS(found, null, ctx);
        data = anchors.get(found);
      }
      if (data?.res === undefined) {
        const msg = "This should not happen: Alias anchor was not resolved?";
        throw new ReferenceError(msg);
      }
      if (maxAliasCount >= 0) {
        data.count += 1;
        if (data.aliasCount === 0)
          data.aliasCount = getAliasCount(doc, found, anchors);
        if (data.count * data.aliasCount > maxAliasCount) {
          const msg = "Excessive alias count indicates a resource exhaustion attack";
          throw new ReferenceError(msg);
        }
      }
    }
    return found;
  }
  toJSON(_arg, ctx) {
    if (!ctx)
      return { source: this.source };
    const source = this.resolve(ctx.doc, ctx);
    if (!source) {
      const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
      throw new ReferenceError(msg);
    }
    return ctx.anchors.get(source).res;
  }
  toString(ctx, _onComment, _onChompKeep) {
    const src = `*${this.source}`;
    if (ctx) {
      anchorIsValid(this.source);
      if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
        const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
        throw new Error(msg);
      }
      if (ctx.implicitKey)
        return `${src} `;
    }
    return src;
  }
}
function getAliasCount(doc, node, anchors) {
  if (isAlias(node)) {
    const source = node.resolve(doc);
    const anchor = anchors && source && anchors.get(source);
    return anchor ? anchor.count * anchor.aliasCount : 0;
  } else if (isCollection(node)) {
    let count = 0;
    for (const item of node.items) {
      const c = getAliasCount(doc, item, anchors);
      if (c > count)
        count = c;
    }
    return count;
  } else if (isPair(node)) {
    const kc = getAliasCount(doc, node.key, anchors);
    const vc = getAliasCount(doc, node.value, anchors);
    return Math.max(kc, vc);
  }
  return 1;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Scalar.js
var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";

class Scalar extends NodeBase {
  constructor(value) {
    super(SCALAR);
    this.value = value;
  }
  toJSON(arg, ctx) {
    return ctx?.keep ? this.value : toJS(this.value, arg, ctx);
  }
  toString() {
    return String(this.value);
  }
}
Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
Scalar.PLAIN = "PLAIN";
Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/doc/createNode.js
var defaultTagPrefix = "tag:yaml.org,2002:";
function findTagObject(value, tagName, tags) {
  if (tagName) {
    const match = tags.filter((t) => t.tag === tagName);
    const tagObj = match.find((t) => !t.format) ?? match[0];
    if (!tagObj)
      throw new Error(`Tag ${tagName} not found`);
    return tagObj;
  }
  return tags.find((t) => t.identify?.(value) && !t.format);
}
function createNode(value, tagName, ctx) {
  if (isDocument(value))
    value = value.contents;
  if (isNode(value))
    return value;
  if (isPair(value)) {
    const map = ctx.schema[MAP].createNode?.(ctx.schema, null, ctx);
    map.items.push(value);
    return map;
  }
  if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
    value = value.valueOf();
  }
  const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
  let ref = undefined;
  if (aliasDuplicateObjects && value && typeof value === "object") {
    ref = sourceObjects.get(value);
    if (ref) {
      ref.anchor ?? (ref.anchor = onAnchor(value));
      return new Alias(ref.anchor);
    } else {
      ref = { anchor: null, node: null };
      sourceObjects.set(value, ref);
    }
  }
  if (tagName?.startsWith("!!"))
    tagName = defaultTagPrefix + tagName.slice(2);
  let tagObj = findTagObject(value, tagName, schema.tags);
  if (!tagObj) {
    if (value && typeof value.toJSON === "function") {
      value = value.toJSON();
    }
    if (!value || typeof value !== "object") {
      const node = new Scalar(value);
      if (ref)
        ref.node = node;
      return node;
    }
    tagObj = value instanceof Map ? schema[MAP] : Symbol.iterator in Object(value) ? schema[SEQ] : schema[MAP];
  }
  if (onTagObj) {
    onTagObj(tagObj);
    delete ctx.onTagObj;
  }
  const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar(value);
  if (tagName)
    node.tag = tagName;
  else if (!tagObj.default)
    node.tag = tagObj.tag;
  if (ref)
    ref.node = node;
  return node;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Collection.js
function collectionFromPath(schema, path, value) {
  let v = value;
  for (let i = path.length - 1;i >= 0; --i) {
    const k = path[i];
    if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
      const a = [];
      a[k] = v;
      v = a;
    } else {
      v = new Map([[k, v]]);
    }
  }
  return createNode(v, undefined, {
    aliasDuplicateObjects: false,
    keepUndefined: false,
    onAnchor: () => {
      throw new Error("This should not happen, please report a bug.");
    },
    schema,
    sourceObjects: new Map
  });
}
var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;

class Collection extends NodeBase {
  constructor(type, schema) {
    super(type);
    Object.defineProperty(this, "schema", {
      value: schema,
      configurable: true,
      enumerable: false,
      writable: true
    });
  }
  clone(schema) {
    const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
    if (schema)
      copy.schema = schema;
    copy.items = copy.items.map((it) => isNode(it) || isPair(it) ? it.clone(schema) : it);
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  addIn(path, value) {
    if (isEmptyPath(path))
      this.add(value);
    else {
      const [key, ...rest] = path;
      const node = this.get(key, true);
      if (isCollection(node))
        node.addIn(rest, value);
      else if (node === undefined && this.schema)
        this.set(key, collectionFromPath(this.schema, rest, value));
      else
        throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
    }
  }
  deleteIn(path) {
    const [key, ...rest] = path;
    if (rest.length === 0)
      return this.delete(key);
    const node = this.get(key, true);
    if (isCollection(node))
      return node.deleteIn(rest);
    else
      throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
  }
  getIn(path, keepScalar) {
    const [key, ...rest] = path;
    const node = this.get(key, true);
    if (rest.length === 0)
      return !keepScalar && isScalar(node) ? node.value : node;
    else
      return isCollection(node) ? node.getIn(rest, keepScalar) : undefined;
  }
  hasAllNullValues(allowScalar) {
    return this.items.every((node) => {
      if (!isPair(node))
        return false;
      const n = node.value;
      return n == null || allowScalar && isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
    });
  }
  hasIn(path) {
    const [key, ...rest] = path;
    if (rest.length === 0)
      return this.has(key);
    const node = this.get(key, true);
    return isCollection(node) ? node.hasIn(rest) : false;
  }
  setIn(path, value) {
    const [key, ...rest] = path;
    if (rest.length === 0) {
      this.set(key, value);
    } else {
      const node = this.get(key, true);
      if (isCollection(node))
        node.setIn(rest, value);
      else if (node === undefined && this.schema)
        this.set(key, collectionFromPath(this.schema, rest, value));
      else
        throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
    }
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyComment.js
var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
function indentComment(comment, indent) {
  if (/^\n+$/.test(comment))
    return comment.substring(1);
  return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
}
var lineComment = (str, indent, comment) => str.endsWith(`
`) ? indentComment(comment, indent) : comment.includes(`
`) ? `
` + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/foldFlowLines.js
var FOLD_FLOW = "flow";
var FOLD_BLOCK = "block";
var FOLD_QUOTED = "quoted";
function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
  if (!lineWidth || lineWidth < 0)
    return text;
  if (lineWidth < minContentWidth)
    minContentWidth = 0;
  const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
  if (text.length <= endStep)
    return text;
  const folds = [];
  const escapedFolds = {};
  let end = lineWidth - indent.length;
  if (typeof indentAtStart === "number") {
    if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
      folds.push(0);
    else
      end = lineWidth - indentAtStart;
  }
  let split = undefined;
  let prev = undefined;
  let overflow = false;
  let i = -1;
  let escStart = -1;
  let escEnd = -1;
  if (mode === FOLD_BLOCK) {
    i = consumeMoreIndentedLines(text, i, indent.length);
    if (i !== -1)
      end = i + endStep;
  }
  for (let ch;ch = text[i += 1]; ) {
    if (mode === FOLD_QUOTED && ch === "\\") {
      escStart = i;
      switch (text[i + 1]) {
        case "x":
          i += 3;
          break;
        case "u":
          i += 5;
          break;
        case "U":
          i += 9;
          break;
        default:
          i += 1;
      }
      escEnd = i;
    }
    if (ch === `
`) {
      if (mode === FOLD_BLOCK)
        i = consumeMoreIndentedLines(text, i, indent.length);
      end = i + indent.length + endStep;
      split = undefined;
    } else {
      if (ch === " " && prev && prev !== " " && prev !== `
` && prev !== "\t") {
        const next = text[i + 1];
        if (next && next !== " " && next !== `
` && next !== "\t")
          split = i;
      }
      if (i >= end) {
        if (split) {
          folds.push(split);
          end = split + endStep;
          split = undefined;
        } else if (mode === FOLD_QUOTED) {
          while (prev === " " || prev === "\t") {
            prev = ch;
            ch = text[i += 1];
            overflow = true;
          }
          const j = i > escEnd + 1 ? i - 2 : escStart - 1;
          if (escapedFolds[j])
            return text;
          folds.push(j);
          escapedFolds[j] = true;
          end = j + endStep;
          split = undefined;
        } else {
          overflow = true;
        }
      }
    }
    prev = ch;
  }
  if (overflow && onOverflow)
    onOverflow();
  if (folds.length === 0)
    return text;
  if (onFold)
    onFold();
  let res = text.slice(0, folds[0]);
  for (let i = 0;i < folds.length; ++i) {
    const fold = folds[i];
    const end = folds[i + 1] || text.length;
    if (fold === 0)
      res = `
${indent}${text.slice(0, end)}`;
    else {
      if (mode === FOLD_QUOTED && escapedFolds[fold])
        res += `${text[fold]}\\`;
      res += `
${indent}${text.slice(fold + 1, end)}`;
    }
  }
  return res;
}
function consumeMoreIndentedLines(text, i, indent) {
  let end = i;
  let start = i + 1;
  let ch = text[start];
  while (ch === " " || ch === "\t") {
    if (i < start + indent) {
      ch = text[++i];
    } else {
      do {
        ch = text[++i];
      } while (ch && ch !== `
`);
      end = i;
      start = i + 1;
      ch = text[start];
    }
  }
  return end;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyString.js
var getFoldOptions = (ctx, isBlock) => ({
  indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
  lineWidth: ctx.options.lineWidth,
  minContentWidth: ctx.options.minContentWidth
});
var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
function lineLengthOverLimit(str, lineWidth, indentLength) {
  if (!lineWidth || lineWidth < 0)
    return false;
  const limit = lineWidth - indentLength;
  const strLen = str.length;
  if (strLen <= limit)
    return false;
  for (let i = 0, start = 0;i < strLen; ++i) {
    if (str[i] === `
`) {
      if (i - start > limit)
        return true;
      start = i + 1;
      if (strLen - start <= limit)
        return false;
    }
  }
  return true;
}
function doubleQuotedString(value, ctx) {
  const json = JSON.stringify(value);
  if (ctx.options.doubleQuotedAsJSON)
    return json;
  const { implicitKey } = ctx;
  const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
  const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
  let str = "";
  let start = 0;
  for (let i = 0, ch = json[i];ch; ch = json[++i]) {
    if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
      str += json.slice(start, i) + "\\ ";
      i += 1;
      start = i;
      ch = "\\";
    }
    if (ch === "\\")
      switch (json[i + 1]) {
        case "u":
          {
            str += json.slice(start, i);
            const code = json.substr(i + 2, 4);
            switch (code) {
              case "0000":
                str += "\\0";
                break;
              case "0007":
                str += "\\a";
                break;
              case "000b":
                str += "\\v";
                break;
              case "001b":
                str += "\\e";
                break;
              case "0085":
                str += "\\N";
                break;
              case "00a0":
                str += "\\_";
                break;
              case "2028":
                str += "\\L";
                break;
              case "2029":
                str += "\\P";
                break;
              default:
                if (code.substr(0, 2) === "00")
                  str += "\\x" + code.substr(2);
                else
                  str += json.substr(i, 6);
            }
            i += 5;
            start = i + 1;
          }
          break;
        case "n":
          if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
            i += 1;
          } else {
            str += json.slice(start, i) + `

`;
            while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
              str += `
`;
              i += 2;
            }
            str += indent;
            if (json[i + 2] === " ")
              str += "\\";
            i += 1;
            start = i + 1;
          }
          break;
        default:
          i += 1;
      }
  }
  str = start ? str + json.slice(start) : json;
  return implicitKey ? str : foldFlowLines(str, indent, FOLD_QUOTED, getFoldOptions(ctx, false));
}
function singleQuotedString(value, ctx) {
  if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes(`
`) || /[ \t]\n|\n[ \t]/.test(value))
    return doubleQuotedString(value, ctx);
  const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
  const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
  return ctx.implicitKey ? res : foldFlowLines(res, indent, FOLD_FLOW, getFoldOptions(ctx, false));
}
function quotedString(value, ctx) {
  const { singleQuote } = ctx.options;
  let qs;
  if (singleQuote === false)
    qs = doubleQuotedString;
  else {
    const hasDouble = value.includes('"');
    const hasSingle = value.includes("'");
    if (hasDouble && !hasSingle)
      qs = singleQuotedString;
    else if (hasSingle && !hasDouble)
      qs = doubleQuotedString;
    else
      qs = singleQuote ? singleQuotedString : doubleQuotedString;
  }
  return qs(value, ctx);
}
var blockEndNewlines;
try {
  blockEndNewlines = new RegExp(`(^|(?<!
))
+(?!
|$)`, "g");
} catch {
  blockEndNewlines = /\n+(?!\n|$)/g;
}
function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
  const { blockQuote, commentString, lineWidth } = ctx.options;
  if (!blockQuote || /\n[\t ]+$/.test(value)) {
    return quotedString(value, ctx);
  }
  const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
  const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.BLOCK_FOLDED ? false : type === Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
  if (!value)
    return literal ? `|
` : `>
`;
  let chomp;
  let endStart;
  for (endStart = value.length;endStart > 0; --endStart) {
    const ch = value[endStart - 1];
    if (ch !== `
` && ch !== "\t" && ch !== " ")
      break;
  }
  let end = value.substring(endStart);
  const endNlPos = end.indexOf(`
`);
  if (endNlPos === -1) {
    chomp = "-";
  } else if (value === end || endNlPos !== end.length - 1) {
    chomp = "+";
    if (onChompKeep)
      onChompKeep();
  } else {
    chomp = "";
  }
  if (end) {
    value = value.slice(0, -end.length);
    if (end[end.length - 1] === `
`)
      end = end.slice(0, -1);
    end = end.replace(blockEndNewlines, `$&${indent}`);
  }
  let startWithSpace = false;
  let startEnd;
  let startNlPos = -1;
  for (startEnd = 0;startEnd < value.length; ++startEnd) {
    const ch = value[startEnd];
    if (ch === " ")
      startWithSpace = true;
    else if (ch === `
`)
      startNlPos = startEnd;
    else
      break;
  }
  let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
  if (start) {
    value = value.substring(start.length);
    start = start.replace(/\n+/g, `$&${indent}`);
  }
  const indentSize = indent ? "2" : "1";
  let header = (startWithSpace ? indentSize : "") + chomp;
  if (comment) {
    header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
    if (onComment)
      onComment();
  }
  if (!literal) {
    const foldedValue = value.replace(/\n+/g, `
$&`).replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
    let literalFallback = false;
    const foldOptions = getFoldOptions(ctx, true);
    if (blockQuote !== "folded" && type !== Scalar.BLOCK_FOLDED) {
      foldOptions.onOverflow = () => {
        literalFallback = true;
      };
    }
    const body = foldFlowLines(`${start}${foldedValue}${end}`, indent, FOLD_BLOCK, foldOptions);
    if (!literalFallback)
      return `>${header}
${indent}${body}`;
  }
  value = value.replace(/\n+/g, `$&${indent}`);
  return `|${header}
${indent}${start}${value}${end}`;
}
function plainString(item, ctx, onComment, onChompKeep) {
  const { type, value } = item;
  const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
  if (implicitKey && value.includes(`
`) || inFlow && /[[\]{},]/.test(value)) {
    return quotedString(value, ctx);
  }
  if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
    return implicitKey || inFlow || !value.includes(`
`) ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
  }
  if (!implicitKey && !inFlow && type !== Scalar.PLAIN && value.includes(`
`)) {
    return blockString(item, ctx, onComment, onChompKeep);
  }
  if (containsDocumentMarker(value)) {
    if (indent === "") {
      ctx.forceBlockIndent = true;
      return blockString(item, ctx, onComment, onChompKeep);
    } else if (implicitKey && indent === indentStep) {
      return quotedString(value, ctx);
    }
  }
  const str = value.replace(/\n+/g, `$&
${indent}`);
  if (actualString) {
    const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
    const { compat, tags } = ctx.doc.schema;
    if (tags.some(test) || compat?.some(test))
      return quotedString(value, ctx);
  }
  return implicitKey ? str : foldFlowLines(str, indent, FOLD_FLOW, getFoldOptions(ctx, false));
}
function stringifyString(item, ctx, onComment, onChompKeep) {
  const { implicitKey, inFlow } = ctx;
  const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
  let { type } = item;
  if (type !== Scalar.QUOTE_DOUBLE) {
    if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
      type = Scalar.QUOTE_DOUBLE;
  }
  const _stringify = (_type) => {
    switch (_type) {
      case Scalar.BLOCK_FOLDED:
      case Scalar.BLOCK_LITERAL:
        return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
      case Scalar.QUOTE_DOUBLE:
        return doubleQuotedString(ss.value, ctx);
      case Scalar.QUOTE_SINGLE:
        return singleQuotedString(ss.value, ctx);
      case Scalar.PLAIN:
        return plainString(ss, ctx, onComment, onChompKeep);
      default:
        return null;
    }
  };
  let res = _stringify(type);
  if (res === null) {
    const { defaultKeyType, defaultStringType } = ctx.options;
    const t = implicitKey && defaultKeyType || defaultStringType;
    res = _stringify(t);
    if (res === null)
      throw new Error(`Unsupported default string type ${t}`);
  }
  return res;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringify.js
function createStringifyContext(doc, options) {
  const opt = Object.assign({
    blockQuote: true,
    commentString: stringifyComment,
    defaultKeyType: null,
    defaultStringType: "PLAIN",
    directives: null,
    doubleQuotedAsJSON: false,
    doubleQuotedMinMultiLineLength: 40,
    falseStr: "false",
    flowCollectionPadding: true,
    indentSeq: true,
    lineWidth: 80,
    minContentWidth: 20,
    nullStr: "null",
    simpleKeys: false,
    singleQuote: null,
    trailingComma: false,
    trueStr: "true",
    verifyAliasOrder: true
  }, doc.schema.toStringOptions, options);
  let inFlow;
  switch (opt.collectionStyle) {
    case "block":
      inFlow = false;
      break;
    case "flow":
      inFlow = true;
      break;
    default:
      inFlow = null;
  }
  return {
    anchors: new Set,
    doc,
    flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
    indent: "",
    indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
    inFlow,
    options: opt
  };
}
function getTagObject(tags, item) {
  if (item.tag) {
    const match = tags.filter((t) => t.tag === item.tag);
    if (match.length > 0)
      return match.find((t) => t.format === item.format) ?? match[0];
  }
  let tagObj = undefined;
  let obj;
  if (isScalar(item)) {
    obj = item.value;
    let match = tags.filter((t) => t.identify?.(obj));
    if (match.length > 1) {
      const testMatch = match.filter((t) => t.test);
      if (testMatch.length > 0)
        match = testMatch;
    }
    tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
  } else {
    obj = item;
    tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
  }
  if (!tagObj) {
    const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
    throw new Error(`Tag not resolved for ${name} value`);
  }
  return tagObj;
}
function stringifyProps(node, tagObj, { anchors, doc }) {
  if (!doc.directives)
    return "";
  const props = [];
  const anchor = (isScalar(node) || isCollection(node)) && node.anchor;
  if (anchor && anchorIsValid(anchor)) {
    anchors.add(anchor);
    props.push(`&${anchor}`);
  }
  const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
  if (tag)
    props.push(doc.directives.tagString(tag));
  return props.join(" ");
}
function stringify(item, ctx, onComment, onChompKeep) {
  if (isPair(item))
    return item.toString(ctx, onComment, onChompKeep);
  if (isAlias(item)) {
    if (ctx.doc.directives)
      return item.toString(ctx);
    if (ctx.resolvedAliases?.has(item)) {
      throw new TypeError(`Cannot stringify circular structure without alias nodes`);
    } else {
      if (ctx.resolvedAliases)
        ctx.resolvedAliases.add(item);
      else
        ctx.resolvedAliases = new Set([item]);
      item = item.resolve(ctx.doc);
    }
  }
  let tagObj = undefined;
  const node = isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
  tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
  const props = stringifyProps(node, tagObj, ctx);
  if (props.length > 0)
    ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
  const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : isScalar(node) ? stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
  if (!props)
    return str;
  return isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyPair.js
function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
  const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
  let keyComment = isNode(key) && key.comment || null;
  if (simpleKeys) {
    if (keyComment) {
      throw new Error("With simple keys, key nodes cannot have comments");
    }
    if (isCollection(key) || !isNode(key) && typeof key === "object") {
      const msg = "With simple keys, collection cannot be used as a key value";
      throw new Error(msg);
    }
  }
  let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || isCollection(key) || (isScalar(key) ? key.type === Scalar.BLOCK_FOLDED || key.type === Scalar.BLOCK_LITERAL : typeof key === "object"));
  ctx = Object.assign({}, ctx, {
    allNullValues: false,
    implicitKey: !explicitKey && (simpleKeys || !allNullValues),
    indent: indent + indentStep
  });
  let keyCommentDone = false;
  let chompKeep = false;
  let str = stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
  if (!explicitKey && !ctx.inFlow && str.length > 1024) {
    if (simpleKeys)
      throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
    explicitKey = true;
  }
  if (ctx.inFlow) {
    if (allNullValues || value == null) {
      if (keyCommentDone && onComment)
        onComment();
      return str === "" ? "?" : explicitKey ? `? ${str}` : str;
    }
  } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
    str = `? ${str}`;
    if (keyComment && !keyCommentDone) {
      str += lineComment(str, ctx.indent, commentString(keyComment));
    } else if (chompKeep && onChompKeep)
      onChompKeep();
    return str;
  }
  if (keyCommentDone)
    keyComment = null;
  if (explicitKey) {
    if (keyComment)
      str += lineComment(str, ctx.indent, commentString(keyComment));
    str = `? ${str}
${indent}:`;
  } else {
    str = `${str}:`;
    if (keyComment)
      str += lineComment(str, ctx.indent, commentString(keyComment));
  }
  let vsb, vcb, valueComment;
  if (isNode(value)) {
    vsb = !!value.spaceBefore;
    vcb = value.commentBefore;
    valueComment = value.comment;
  } else {
    vsb = false;
    vcb = null;
    valueComment = null;
    if (value && typeof value === "object")
      value = doc.createNode(value);
  }
  ctx.implicitKey = false;
  if (!explicitKey && !keyComment && isScalar(value))
    ctx.indentAtStart = str.length + 1;
  chompKeep = false;
  if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && isSeq(value) && !value.flow && !value.tag && !value.anchor) {
    ctx.indent = ctx.indent.substring(2);
  }
  let valueCommentDone = false;
  const valueStr = stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
  let ws = " ";
  if (keyComment || vsb || vcb) {
    ws = vsb ? `
` : "";
    if (vcb) {
      const cs = commentString(vcb);
      ws += `
${indentComment(cs, ctx.indent)}`;
    }
    if (valueStr === "" && !ctx.inFlow) {
      if (ws === `
` && valueComment)
        ws = `

`;
    } else {
      ws += `
${ctx.indent}`;
    }
  } else if (!explicitKey && isCollection(value)) {
    const vs0 = valueStr[0];
    const nl0 = valueStr.indexOf(`
`);
    const hasNewline = nl0 !== -1;
    const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
    if (hasNewline || !flow) {
      let hasPropsLine = false;
      if (hasNewline && (vs0 === "&" || vs0 === "!")) {
        let sp0 = valueStr.indexOf(" ");
        if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
          sp0 = valueStr.indexOf(" ", sp0 + 1);
        }
        if (sp0 === -1 || nl0 < sp0)
          hasPropsLine = true;
      }
      if (!hasPropsLine)
        ws = `
${ctx.indent}`;
    }
  } else if (valueStr === "" || valueStr[0] === `
`) {
    ws = "";
  }
  str += ws + valueStr;
  if (ctx.inFlow) {
    if (valueCommentDone && onComment)
      onComment();
  } else if (valueComment && !valueCommentDone) {
    str += lineComment(str, ctx.indent, commentString(valueComment));
  } else if (chompKeep && onChompKeep) {
    onChompKeep();
  }
  return str;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/log.js
function warn(logLevel, warning) {
  if (logLevel === "debug" || logLevel === "warn") {
    console.warn(warning);
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/merge.js
var MERGE_KEY = "<<";
var merge = {
  identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
  default: "key",
  tag: "tag:yaml.org,2002:merge",
  test: /^<<$/,
  resolve: () => Object.assign(new Scalar(Symbol(MERGE_KEY)), {
    addToJSMap: addMergeToJSMap
  }),
  stringify: () => MERGE_KEY
};
var isMergeKey = (ctx, key) => (merge.identify(key) || isScalar(key) && (!key.type || key.type === Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
function addMergeToJSMap(ctx, map, value) {
  const source = resolveAliasValue(ctx, value);
  if (isSeq(source))
    for (const it of source.items)
      mergeValue(ctx, map, it);
  else if (Array.isArray(source))
    for (const it of source)
      mergeValue(ctx, map, it);
  else
    mergeValue(ctx, map, source);
}
function mergeValue(ctx, map, value) {
  const source = resolveAliasValue(ctx, value);
  if (!isMap(source))
    throw new Error("Merge sources must be maps or map aliases");
  const srcMap = source.toJSON(null, ctx, Map);
  for (const [key, value] of srcMap) {
    if (map instanceof Map) {
      if (!map.has(key))
        map.set(key, value);
    } else if (map instanceof Set) {
      map.add(key);
    } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
      Object.defineProperty(map, key, {
        value,
        writable: true,
        enumerable: true,
        configurable: true
      });
    }
  }
  return map;
}
function resolveAliasValue(ctx, value) {
  return ctx && isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/addPairToJSMap.js
function addPairToJSMap(ctx, map, { key, value }) {
  if (isNode(key) && key.addToJSMap)
    key.addToJSMap(ctx, map, value);
  else if (isMergeKey(ctx, key))
    addMergeToJSMap(ctx, map, value);
  else {
    const jsKey = toJS(key, "", ctx);
    if (map instanceof Map) {
      map.set(jsKey, toJS(value, jsKey, ctx));
    } else if (map instanceof Set) {
      map.add(jsKey);
    } else {
      const stringKey = stringifyKey(key, jsKey, ctx);
      const jsValue = toJS(value, stringKey, ctx);
      if (stringKey in map)
        Object.defineProperty(map, stringKey, {
          value: jsValue,
          writable: true,
          enumerable: true,
          configurable: true
        });
      else
        map[stringKey] = jsValue;
    }
  }
  return map;
}
function stringifyKey(key, jsKey, ctx) {
  if (jsKey === null)
    return "";
  if (typeof jsKey !== "object")
    return String(jsKey);
  if (isNode(key) && ctx?.doc) {
    const strCtx = createStringifyContext(ctx.doc, {});
    strCtx.anchors = new Set;
    for (const node of ctx.anchors.keys())
      strCtx.anchors.add(node.anchor);
    strCtx.inFlow = true;
    strCtx.inStringifyKey = true;
    const strKey = key.toString(strCtx);
    if (!ctx.mapKeyWarned) {
      let jsonStr = JSON.stringify(strKey);
      if (jsonStr.length > 40)
        jsonStr = jsonStr.substring(0, 36) + '..."';
      warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
      ctx.mapKeyWarned = true;
    }
    return strKey;
  }
  return JSON.stringify(jsKey);
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Pair.js
function createPair(key, value, ctx) {
  const k = createNode(key, undefined, ctx);
  const v = createNode(value, undefined, ctx);
  return new Pair(k, v);
}

class Pair {
  constructor(key, value = null) {
    Object.defineProperty(this, NODE_TYPE, { value: PAIR });
    this.key = key;
    this.value = value;
  }
  clone(schema) {
    let { key, value } = this;
    if (isNode(key))
      key = key.clone(schema);
    if (isNode(value))
      value = value.clone(schema);
    return new Pair(key, value);
  }
  toJSON(_, ctx) {
    const pair = ctx?.mapAsMap ? new Map : {};
    return addPairToJSMap(ctx, pair, this);
  }
  toString(ctx, onComment, onChompKeep) {
    return ctx?.doc ? stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyCollection.js
function stringifyCollection(collection, ctx, options) {
  const flow = ctx.inFlow ?? collection.flow;
  const stringify = flow ? stringifyFlowCollection : stringifyBlockCollection;
  return stringify(collection, ctx, options);
}
function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
  const { indent, options: { commentString } } = ctx;
  const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
  let chompKeep = false;
  const lines = [];
  for (let i = 0;i < items.length; ++i) {
    const item = items[i];
    let comment = null;
    if (isNode(item)) {
      if (!chompKeep && item.spaceBefore)
        lines.push("");
      addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
      if (item.comment)
        comment = item.comment;
    } else if (isPair(item)) {
      const ik = isNode(item.key) ? item.key : null;
      if (ik) {
        if (!chompKeep && ik.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
      }
    }
    chompKeep = false;
    let str = stringify(item, itemCtx, () => comment = null, () => chompKeep = true);
    if (comment)
      str += lineComment(str, itemIndent, commentString(comment));
    if (chompKeep && comment)
      chompKeep = false;
    lines.push(blockItemPrefix + str);
  }
  let str;
  if (lines.length === 0) {
    str = flowChars.start + flowChars.end;
  } else {
    str = lines[0];
    for (let i = 1;i < lines.length; ++i) {
      const line = lines[i];
      str += line ? `
${indent}${line}` : `
`;
    }
  }
  if (comment) {
    str += `
` + indentComment(commentString(comment), indent);
    if (onComment)
      onComment();
  } else if (chompKeep && onChompKeep)
    onChompKeep();
  return str;
}
function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
  const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
  itemIndent += indentStep;
  const itemCtx = Object.assign({}, ctx, {
    indent: itemIndent,
    inFlow: true,
    type: null
  });
  let reqNewline = false;
  let linesAtValue = 0;
  const lines = [];
  for (let i = 0;i < items.length; ++i) {
    const item = items[i];
    let comment = null;
    if (isNode(item)) {
      if (item.spaceBefore)
        lines.push("");
      addCommentBefore(ctx, lines, item.commentBefore, false);
      if (item.comment)
        comment = item.comment;
    } else if (isPair(item)) {
      const ik = isNode(item.key) ? item.key : null;
      if (ik) {
        if (ik.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, ik.commentBefore, false);
        if (ik.comment)
          reqNewline = true;
      }
      const iv = isNode(item.value) ? item.value : null;
      if (iv) {
        if (iv.comment)
          comment = iv.comment;
        if (iv.commentBefore)
          reqNewline = true;
      } else if (item.value == null && ik?.comment) {
        comment = ik.comment;
      }
    }
    if (comment)
      reqNewline = true;
    let str = stringify(item, itemCtx, () => comment = null);
    reqNewline || (reqNewline = lines.length > linesAtValue || str.includes(`
`));
    if (i < items.length - 1) {
      str += ",";
    } else if (ctx.options.trailingComma) {
      if (ctx.options.lineWidth > 0) {
        reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
      }
      if (reqNewline) {
        str += ",";
      }
    }
    if (comment)
      str += lineComment(str, itemIndent, commentString(comment));
    lines.push(str);
    linesAtValue = lines.length;
  }
  const { start, end } = flowChars;
  if (lines.length === 0) {
    return start + end;
  } else {
    if (!reqNewline) {
      const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
      reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
    }
    if (reqNewline) {
      let str = start;
      for (const line of lines)
        str += line ? `
${indentStep}${indent}${line}` : `
`;
      return `${str}
${indent}${end}`;
    } else {
      return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
    }
  }
}
function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
  if (comment && chompKeep)
    comment = comment.replace(/^\n+/, "");
  if (comment) {
    const ic = indentComment(commentString(comment), indent);
    lines.push(ic.trimStart());
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/YAMLMap.js
function findPair(items, key) {
  const k = isScalar(key) ? key.value : key;
  for (const it of items) {
    if (isPair(it)) {
      if (it.key === key || it.key === k)
        return it;
      if (isScalar(it.key) && it.key.value === k)
        return it;
    }
  }
  return;
}

class YAMLMap extends Collection {
  static get tagName() {
    return "tag:yaml.org,2002:map";
  }
  constructor(schema) {
    super(MAP, schema);
    this.items = [];
  }
  static from(schema, obj, ctx) {
    const { keepUndefined, replacer } = ctx;
    const map = new this(schema);
    const add = (key, value) => {
      if (typeof replacer === "function")
        value = replacer.call(obj, key, value);
      else if (Array.isArray(replacer) && !replacer.includes(key))
        return;
      if (value !== undefined || keepUndefined)
        map.items.push(createPair(key, value, ctx));
    };
    if (obj instanceof Map) {
      for (const [key, value] of obj)
        add(key, value);
    } else if (obj && typeof obj === "object") {
      for (const key of Object.keys(obj))
        add(key, obj[key]);
    }
    if (typeof schema.sortMapEntries === "function") {
      map.items.sort(schema.sortMapEntries);
    }
    return map;
  }
  add(pair, overwrite) {
    let _pair;
    if (isPair(pair))
      _pair = pair;
    else if (!pair || typeof pair !== "object" || !("key" in pair)) {
      _pair = new Pair(pair, pair?.value);
    } else
      _pair = new Pair(pair.key, pair.value);
    const prev = findPair(this.items, _pair.key);
    const sortEntries = this.schema?.sortMapEntries;
    if (prev) {
      if (!overwrite)
        throw new Error(`Key ${_pair.key} already set`);
      if (isScalar(prev.value) && isScalarValue(_pair.value))
        prev.value.value = _pair.value;
      else
        prev.value = _pair.value;
    } else if (sortEntries) {
      const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
      if (i === -1)
        this.items.push(_pair);
      else
        this.items.splice(i, 0, _pair);
    } else {
      this.items.push(_pair);
    }
  }
  delete(key) {
    const it = findPair(this.items, key);
    if (!it)
      return false;
    const del = this.items.splice(this.items.indexOf(it), 1);
    return del.length > 0;
  }
  get(key, keepScalar) {
    const it = findPair(this.items, key);
    const node = it?.value;
    return (!keepScalar && isScalar(node) ? node.value : node) ?? undefined;
  }
  has(key) {
    return !!findPair(this.items, key);
  }
  set(key, value) {
    this.add(new Pair(key, value), true);
  }
  toJSON(_, ctx, Type) {
    const map = Type ? new Type : ctx?.mapAsMap ? new Map : {};
    if (ctx?.onCreate)
      ctx.onCreate(map);
    for (const item of this.items)
      addPairToJSMap(ctx, map, item);
    return map;
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    for (const item of this.items) {
      if (!isPair(item))
        throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
    }
    if (!ctx.allNullValues && this.hasAllNullValues(false))
      ctx = Object.assign({}, ctx, { allNullValues: true });
    return stringifyCollection(this, ctx, {
      blockItemPrefix: "",
      flowChars: { start: "{", end: "}" },
      itemIndent: ctx.indent || "",
      onChompKeep,
      onComment
    });
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/common/map.js
var map = {
  collection: "map",
  default: true,
  nodeClass: YAMLMap,
  tag: "tag:yaml.org,2002:map",
  resolve(map, onError) {
    if (!isMap(map))
      onError("Expected a mapping for this tag");
    return map;
  },
  createNode: (schema, obj, ctx) => YAMLMap.from(schema, obj, ctx)
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/YAMLSeq.js
class YAMLSeq extends Collection {
  static get tagName() {
    return "tag:yaml.org,2002:seq";
  }
  constructor(schema) {
    super(SEQ, schema);
    this.items = [];
  }
  add(value) {
    this.items.push(value);
  }
  delete(key) {
    const idx = asItemIndex(key);
    if (typeof idx !== "number")
      return false;
    const del = this.items.splice(idx, 1);
    return del.length > 0;
  }
  get(key, keepScalar) {
    const idx = asItemIndex(key);
    if (typeof idx !== "number")
      return;
    const it = this.items[idx];
    return !keepScalar && isScalar(it) ? it.value : it;
  }
  has(key) {
    const idx = asItemIndex(key);
    return typeof idx === "number" && idx < this.items.length;
  }
  set(key, value) {
    const idx = asItemIndex(key);
    if (typeof idx !== "number")
      throw new Error(`Expected a valid index, not ${key}.`);
    const prev = this.items[idx];
    if (isScalar(prev) && isScalarValue(value))
      prev.value = value;
    else
      this.items[idx] = value;
  }
  toJSON(_, ctx) {
    const seq = [];
    if (ctx?.onCreate)
      ctx.onCreate(seq);
    let i = 0;
    for (const item of this.items)
      seq.push(toJS(item, String(i++), ctx));
    return seq;
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    return stringifyCollection(this, ctx, {
      blockItemPrefix: "- ",
      flowChars: { start: "[", end: "]" },
      itemIndent: (ctx.indent || "") + "  ",
      onChompKeep,
      onComment
    });
  }
  static from(schema, obj, ctx) {
    const { replacer } = ctx;
    const seq = new this(schema);
    if (obj && Symbol.iterator in Object(obj)) {
      let i = 0;
      for (let it of obj) {
        if (typeof replacer === "function") {
          const key = obj instanceof Set ? it : String(i++);
          it = replacer.call(obj, key, it);
        }
        seq.items.push(createNode(it, undefined, ctx));
      }
    }
    return seq;
  }
}
function asItemIndex(key) {
  let idx = isScalar(key) ? key.value : key;
  if (idx && typeof idx === "string")
    idx = Number(idx);
  return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/common/seq.js
var seq = {
  collection: "seq",
  default: true,
  nodeClass: YAMLSeq,
  tag: "tag:yaml.org,2002:seq",
  resolve(seq, onError) {
    if (!isSeq(seq))
      onError("Expected a sequence for this tag");
    return seq;
  },
  createNode: (schema, obj, ctx) => YAMLSeq.from(schema, obj, ctx)
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/common/string.js
var string2 = {
  identify: (value) => typeof value === "string",
  default: true,
  tag: "tag:yaml.org,2002:str",
  resolve: (str) => str,
  stringify(item, ctx, onComment, onChompKeep) {
    ctx = Object.assign({ actualString: true }, ctx);
    return stringifyString(item, ctx, onComment, onChompKeep);
  }
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/common/null.js
var nullTag = {
  identify: (value) => value == null,
  createNode: () => new Scalar(null),
  default: true,
  tag: "tag:yaml.org,2002:null",
  test: /^(?:~|[Nn]ull|NULL)?$/,
  resolve: () => new Scalar(null),
  stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/core/bool.js
var boolTag = {
  identify: (value) => typeof value === "boolean",
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
  resolve: (str) => new Scalar(str[0] === "t" || str[0] === "T"),
  stringify({ source, value }, ctx) {
    if (source && boolTag.test.test(source)) {
      const sv = source[0] === "t" || source[0] === "T";
      if (value === sv)
        return source;
    }
    return value ? ctx.options.trueStr : ctx.options.falseStr;
  }
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyNumber.js
function stringifyNumber({ format, minFractionDigits, tag, value }) {
  if (typeof value === "bigint")
    return String(value);
  const num = typeof value === "number" ? value : Number(value);
  if (!isFinite(num))
    return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
  let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
  if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
    let i = n.indexOf(".");
    if (i < 0) {
      i = n.length;
      n += ".";
    }
    let d = minFractionDigits - (n.length - i - 1);
    while (d-- > 0)
      n += "0";
  }
  return n;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/core/float.js
var floatNaN = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
  resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
  stringify: stringifyNumber
};
var floatExp = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "EXP",
  test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
  resolve: (str) => parseFloat(str),
  stringify(node) {
    const num = Number(node.value);
    return isFinite(num) ? num.toExponential() : stringifyNumber(node);
  }
};
var float = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
  resolve(str) {
    const node = new Scalar(parseFloat(str));
    const dot = str.indexOf(".");
    if (dot !== -1 && str[str.length - 1] === "0")
      node.minFractionDigits = str.length - dot - 1;
    return node;
  },
  stringify: stringifyNumber
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/core/int.js
var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
function intStringify(node, radix, prefix) {
  const { value } = node;
  if (intIdentify(value) && value >= 0)
    return prefix + value.toString(radix);
  return stringifyNumber(node);
}
var intOct = {
  identify: (value) => intIdentify(value) && value >= 0,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "OCT",
  test: /^0o[0-7]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
  stringify: (node) => intStringify(node, 8, "0o")
};
var int = {
  identify: intIdentify,
  default: true,
  tag: "tag:yaml.org,2002:int",
  test: /^[-+]?[0-9]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
  stringify: stringifyNumber
};
var intHex = {
  identify: (value) => intIdentify(value) && value >= 0,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "HEX",
  test: /^0x[0-9a-fA-F]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
  stringify: (node) => intStringify(node, 16, "0x")
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/core/schema.js
var schema = [
  map,
  seq,
  string2,
  nullTag,
  boolTag,
  intOct,
  int,
  intHex,
  floatNaN,
  floatExp,
  float
];

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/json/schema.js
function intIdentify2(value) {
  return typeof value === "bigint" || Number.isInteger(value);
}
var stringifyJSON = ({ value }) => JSON.stringify(value);
var jsonScalars = [
  {
    identify: (value) => typeof value === "string",
    default: true,
    tag: "tag:yaml.org,2002:str",
    resolve: (str) => str,
    stringify: stringifyJSON
  },
  {
    identify: (value) => value == null,
    createNode: () => new Scalar(null),
    default: true,
    tag: "tag:yaml.org,2002:null",
    test: /^null$/,
    resolve: () => null,
    stringify: stringifyJSON
  },
  {
    identify: (value) => typeof value === "boolean",
    default: true,
    tag: "tag:yaml.org,2002:bool",
    test: /^true$|^false$/,
    resolve: (str) => str === "true",
    stringify: stringifyJSON
  },
  {
    identify: intIdentify2,
    default: true,
    tag: "tag:yaml.org,2002:int",
    test: /^-?(?:0|[1-9][0-9]*)$/,
    resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
    stringify: ({ value }) => intIdentify2(value) ? value.toString() : JSON.stringify(value)
  },
  {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
    resolve: (str) => parseFloat(str),
    stringify: stringifyJSON
  }
];
var jsonError = {
  default: true,
  tag: "",
  test: /^/,
  resolve(str, onError) {
    onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
    return str;
  }
};
var schema2 = [map, seq].concat(jsonScalars, jsonError);

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/binary.js
var binary = {
  identify: (value) => value instanceof Uint8Array,
  default: false,
  tag: "tag:yaml.org,2002:binary",
  resolve(src, onError) {
    if (typeof atob === "function") {
      const str = atob(src.replace(/[\n\r]/g, ""));
      const buffer = new Uint8Array(str.length);
      for (let i = 0;i < str.length; ++i)
        buffer[i] = str.charCodeAt(i);
      return buffer;
    } else {
      onError("This environment does not support reading binary tags; either Buffer or atob is required");
      return src;
    }
  },
  stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
    if (!value)
      return "";
    const buf = value;
    let str;
    if (typeof btoa === "function") {
      let s = "";
      for (let i = 0;i < buf.length; ++i)
        s += String.fromCharCode(buf[i]);
      str = btoa(s);
    } else {
      throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
    }
    type ?? (type = Scalar.BLOCK_LITERAL);
    if (type !== Scalar.QUOTE_DOUBLE) {
      const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
      const n = Math.ceil(str.length / lineWidth);
      const lines = new Array(n);
      for (let i = 0, o = 0;i < n; ++i, o += lineWidth) {
        lines[i] = str.substr(o, lineWidth);
      }
      str = lines.join(type === Scalar.BLOCK_LITERAL ? `
` : " ");
    }
    return stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
  }
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/pairs.js
function resolvePairs(seq, onError) {
  if (isSeq(seq)) {
    for (let i = 0;i < seq.items.length; ++i) {
      let item = seq.items[i];
      if (isPair(item))
        continue;
      else if (isMap(item)) {
        if (item.items.length > 1)
          onError("Each pair must have its own sequence indicator");
        const pair = item.items[0] || new Pair(new Scalar(null));
        if (item.commentBefore)
          pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
        if (item.comment) {
          const cn = pair.value ?? pair.key;
          cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
        }
        item = pair;
      }
      seq.items[i] = isPair(item) ? item : new Pair(item);
    }
  } else
    onError("Expected a sequence for this tag");
  return seq;
}
function createPairs(schema, iterable, ctx) {
  const { replacer } = ctx;
  const pairs = new YAMLSeq(schema);
  pairs.tag = "tag:yaml.org,2002:pairs";
  let i = 0;
  if (iterable && Symbol.iterator in Object(iterable))
    for (let it of iterable) {
      if (typeof replacer === "function")
        it = replacer.call(iterable, String(i++), it);
      let key, value;
      if (Array.isArray(it)) {
        if (it.length === 2) {
          key = it[0];
          value = it[1];
        } else
          throw new TypeError(`Expected [key, value] tuple: ${it}`);
      } else if (it && it instanceof Object) {
        const keys = Object.keys(it);
        if (keys.length === 1) {
          key = keys[0];
          value = it[key];
        } else {
          throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
        }
      } else {
        key = it;
      }
      pairs.items.push(createPair(key, value, ctx));
    }
  return pairs;
}
var pairs = {
  collection: "seq",
  default: false,
  tag: "tag:yaml.org,2002:pairs",
  resolve: resolvePairs,
  createNode: createPairs
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/omap.js
class YAMLOMap extends YAMLSeq {
  constructor() {
    super();
    this.add = YAMLMap.prototype.add.bind(this);
    this.delete = YAMLMap.prototype.delete.bind(this);
    this.get = YAMLMap.prototype.get.bind(this);
    this.has = YAMLMap.prototype.has.bind(this);
    this.set = YAMLMap.prototype.set.bind(this);
    this.tag = YAMLOMap.tag;
  }
  toJSON(_, ctx) {
    if (!ctx)
      return super.toJSON(_);
    const map = new Map;
    if (ctx?.onCreate)
      ctx.onCreate(map);
    for (const pair of this.items) {
      let key, value;
      if (isPair(pair)) {
        key = toJS(pair.key, "", ctx);
        value = toJS(pair.value, key, ctx);
      } else {
        key = toJS(pair, "", ctx);
      }
      if (map.has(key))
        throw new Error("Ordered maps must not include duplicate keys");
      map.set(key, value);
    }
    return map;
  }
  static from(schema, iterable, ctx) {
    const pairs = createPairs(schema, iterable, ctx);
    const omap = new this;
    omap.items = pairs.items;
    return omap;
  }
}
YAMLOMap.tag = "tag:yaml.org,2002:omap";
var omap = {
  collection: "seq",
  identify: (value) => value instanceof Map,
  nodeClass: YAMLOMap,
  default: false,
  tag: "tag:yaml.org,2002:omap",
  resolve(seq, onError) {
    const pairs = resolvePairs(seq, onError);
    const seenKeys = [];
    for (const { key } of pairs.items) {
      if (isScalar(key)) {
        if (seenKeys.includes(key.value)) {
          onError(`Ordered maps must not include duplicate keys: ${key.value}`);
        } else {
          seenKeys.push(key.value);
        }
      }
    }
    return Object.assign(new YAMLOMap, pairs);
  },
  createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/bool.js
function boolStringify({ value, source }, ctx) {
  const boolObj = value ? trueTag : falseTag;
  if (source && boolObj.test.test(source))
    return source;
  return value ? ctx.options.trueStr : ctx.options.falseStr;
}
var trueTag = {
  identify: (value) => value === true,
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
  resolve: () => new Scalar(true),
  stringify: boolStringify
};
var falseTag = {
  identify: (value) => value === false,
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
  resolve: () => new Scalar(false),
  stringify: boolStringify
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/float.js
var floatNaN2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
  resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
  stringify: stringifyNumber
};
var floatExp2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "EXP",
  test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
  resolve: (str) => parseFloat(str.replace(/_/g, "")),
  stringify(node) {
    const num = Number(node.value);
    return isFinite(num) ? num.toExponential() : stringifyNumber(node);
  }
};
var float2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
  resolve(str) {
    const node = new Scalar(parseFloat(str.replace(/_/g, "")));
    const dot = str.indexOf(".");
    if (dot !== -1) {
      const f = str.substring(dot + 1).replace(/_/g, "");
      if (f[f.length - 1] === "0")
        node.minFractionDigits = f.length;
    }
    return node;
  },
  stringify: stringifyNumber
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/int.js
var intIdentify3 = (value) => typeof value === "bigint" || Number.isInteger(value);
function intResolve2(str, offset, radix, { intAsBigInt }) {
  const sign = str[0];
  if (sign === "-" || sign === "+")
    offset += 1;
  str = str.substring(offset).replace(/_/g, "");
  if (intAsBigInt) {
    switch (radix) {
      case 2:
        str = `0b${str}`;
        break;
      case 8:
        str = `0o${str}`;
        break;
      case 16:
        str = `0x${str}`;
        break;
    }
    const n = BigInt(str);
    return sign === "-" ? BigInt(-1) * n : n;
  }
  const n = parseInt(str, radix);
  return sign === "-" ? -1 * n : n;
}
function intStringify2(node, radix, prefix) {
  const { value } = node;
  if (intIdentify3(value)) {
    const str = value.toString(radix);
    return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
  }
  return stringifyNumber(node);
}
var intBin = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "BIN",
  test: /^[-+]?0b[0-1_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 2, 2, opt),
  stringify: (node) => intStringify2(node, 2, "0b")
};
var intOct2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "OCT",
  test: /^[-+]?0[0-7_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 1, 8, opt),
  stringify: (node) => intStringify2(node, 8, "0")
};
var int2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  test: /^[-+]?[0-9][0-9_]*$/,
  resolve: (str, _onError, opt) => intResolve2(str, 0, 10, opt),
  stringify: stringifyNumber
};
var intHex2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "HEX",
  test: /^[-+]?0x[0-9a-fA-F_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 2, 16, opt),
  stringify: (node) => intStringify2(node, 16, "0x")
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/set.js
class YAMLSet extends YAMLMap {
  constructor(schema) {
    super(schema);
    this.tag = YAMLSet.tag;
  }
  add(key) {
    let pair;
    if (isPair(key))
      pair = key;
    else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
      pair = new Pair(key.key, null);
    else
      pair = new Pair(key, null);
    const prev = findPair(this.items, pair.key);
    if (!prev)
      this.items.push(pair);
  }
  get(key, keepPair) {
    const pair = findPair(this.items, key);
    return !keepPair && isPair(pair) ? isScalar(pair.key) ? pair.key.value : pair.key : pair;
  }
  set(key, value) {
    if (typeof value !== "boolean")
      throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
    const prev = findPair(this.items, key);
    if (prev && !value) {
      this.items.splice(this.items.indexOf(prev), 1);
    } else if (!prev && value) {
      this.items.push(new Pair(key));
    }
  }
  toJSON(_, ctx) {
    return super.toJSON(_, ctx, Set);
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    if (this.hasAllNullValues(true))
      return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
    else
      throw new Error("Set items must all have null values");
  }
  static from(schema, iterable, ctx) {
    const { replacer } = ctx;
    const set = new this(schema);
    if (iterable && Symbol.iterator in Object(iterable))
      for (let value of iterable) {
        if (typeof replacer === "function")
          value = replacer.call(iterable, value, value);
        set.items.push(createPair(value, null, ctx));
      }
    return set;
  }
}
YAMLSet.tag = "tag:yaml.org,2002:set";
var set = {
  collection: "map",
  identify: (value) => value instanceof Set,
  nodeClass: YAMLSet,
  default: false,
  tag: "tag:yaml.org,2002:set",
  createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
  resolve(map, onError) {
    if (isMap(map)) {
      if (map.hasAllNullValues(true))
        return Object.assign(new YAMLSet, map);
      else
        onError("Set items must all have null values");
    } else
      onError("Expected a mapping for this tag");
    return map;
  }
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/timestamp.js
function parseSexagesimal(str, asBigInt) {
  const sign = str[0];
  const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
  const num = (n) => asBigInt ? BigInt(n) : Number(n);
  const res = parts.replace(/_/g, "").split(":").reduce((res, p) => res * num(60) + num(p), num(0));
  return sign === "-" ? num(-1) * res : res;
}
function stringifySexagesimal(node) {
  let { value } = node;
  let num = (n) => n;
  if (typeof value === "bigint")
    num = (n) => BigInt(n);
  else if (isNaN(value) || !isFinite(value))
    return stringifyNumber(node);
  let sign = "";
  if (value < 0) {
    sign = "-";
    value *= num(-1);
  }
  const _60 = num(60);
  const parts = [value % _60];
  if (value < 60) {
    parts.unshift(0);
  } else {
    value = (value - parts[0]) / _60;
    parts.unshift(value % _60);
    if (value >= 60) {
      value = (value - parts[0]) / _60;
      parts.unshift(value);
    }
  }
  return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
}
var intTime = {
  identify: (value) => typeof value === "bigint" || Number.isInteger(value),
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "TIME",
  test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
  resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
  stringify: stringifySexagesimal
};
var floatTime = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "TIME",
  test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
  resolve: (str) => parseSexagesimal(str, false),
  stringify: stringifySexagesimal
};
var timestamp = {
  identify: (value) => value instanceof Date,
  default: true,
  tag: "tag:yaml.org,2002:timestamp",
  test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})" + "(?:" + "(?:t|T|[ \\t]+)" + "([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)" + "(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?" + ")?$"),
  resolve(str) {
    const match = str.match(timestamp.test);
    if (!match)
      throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
    const [, year, month, day, hour, minute, second] = match.map(Number);
    const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
    let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
    const tz = match[8];
    if (tz && tz !== "Z") {
      let d = parseSexagesimal(tz, false);
      if (Math.abs(d) < 30)
        d *= 60;
      date -= 60000 * d;
    }
    return new Date(date);
  },
  stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/schema.js
var schema3 = [
  map,
  seq,
  string2,
  nullTag,
  trueTag,
  falseTag,
  intBin,
  intOct2,
  int2,
  intHex2,
  floatNaN2,
  floatExp2,
  float2,
  binary,
  merge,
  omap,
  pairs,
  set,
  intTime,
  floatTime,
  timestamp
];

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/tags.js
var schemas2 = new Map([
  ["core", schema],
  ["failsafe", [map, seq, string2]],
  ["json", schema2],
  ["yaml11", schema3],
  ["yaml-1.1", schema3]
]);
var tagsByName = {
  binary,
  bool: boolTag,
  float,
  floatExp,
  floatNaN,
  floatTime,
  int,
  intHex,
  intOct,
  intTime,
  map,
  merge,
  null: nullTag,
  omap,
  pairs,
  seq,
  set,
  timestamp
};
var coreKnownTags = {
  "tag:yaml.org,2002:binary": binary,
  "tag:yaml.org,2002:merge": merge,
  "tag:yaml.org,2002:omap": omap,
  "tag:yaml.org,2002:pairs": pairs,
  "tag:yaml.org,2002:set": set,
  "tag:yaml.org,2002:timestamp": timestamp
};
function getTags(customTags, schemaName, addMergeTag) {
  const schemaTags = schemas2.get(schemaName);
  if (schemaTags && !customTags) {
    return addMergeTag && !schemaTags.includes(merge) ? schemaTags.concat(merge) : schemaTags.slice();
  }
  let tags = schemaTags;
  if (!tags) {
    if (Array.isArray(customTags))
      tags = [];
    else {
      const keys = Array.from(schemas2.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
      throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
    }
  }
  if (Array.isArray(customTags)) {
    for (const tag of customTags)
      tags = tags.concat(tag);
  } else if (typeof customTags === "function") {
    tags = customTags(tags.slice());
  }
  if (addMergeTag)
    tags = tags.concat(merge);
  return tags.reduce((tags, tag) => {
    const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
    if (!tagObj) {
      const tagName = JSON.stringify(tag);
      const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
      throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
    }
    if (!tags.includes(tagObj))
      tags.push(tagObj);
    return tags;
  }, []);
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/schema/Schema.js
var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;

class Schema {
  constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
    this.compat = Array.isArray(compat) ? getTags(compat, "compat") : compat ? getTags(null, compat) : null;
    this.name = typeof schema === "string" && schema || "core";
    this.knownTags = resolveKnownTags ? coreKnownTags : {};
    this.tags = getTags(customTags, this.name, merge);
    this.toStringOptions = toStringDefaults ?? null;
    Object.defineProperty(this, MAP, { value: map });
    Object.defineProperty(this, SCALAR, { value: string2 });
    Object.defineProperty(this, SEQ, { value: seq });
    this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
  }
  clone() {
    const copy = Object.create(Schema.prototype, Object.getOwnPropertyDescriptors(this));
    copy.tags = this.tags.slice();
    return copy;
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyDocument.js
function stringifyDocument(doc, options) {
  const lines = [];
  let hasDirectives = options.directives === true;
  if (options.directives !== false && doc.directives) {
    const dir = doc.directives.toString(doc);
    if (dir) {
      lines.push(dir);
      hasDirectives = true;
    } else if (doc.directives.docStart)
      hasDirectives = true;
  }
  if (hasDirectives)
    lines.push("---");
  const ctx = createStringifyContext(doc, options);
  const { commentString } = ctx.options;
  if (doc.commentBefore) {
    if (lines.length !== 1)
      lines.unshift("");
    const cs = commentString(doc.commentBefore);
    lines.unshift(indentComment(cs, ""));
  }
  let chompKeep = false;
  let contentComment = null;
  if (doc.contents) {
    if (isNode(doc.contents)) {
      if (doc.contents.spaceBefore && hasDirectives)
        lines.push("");
      if (doc.contents.commentBefore) {
        const cs = commentString(doc.contents.commentBefore);
        lines.push(indentComment(cs, ""));
      }
      ctx.forceBlockIndent = !!doc.comment;
      contentComment = doc.contents.comment;
    }
    const onChompKeep = contentComment ? undefined : () => chompKeep = true;
    let body = stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
    if (contentComment)
      body += lineComment(body, "", commentString(contentComment));
    if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
      lines[lines.length - 1] = `--- ${body}`;
    } else
      lines.push(body);
  } else {
    lines.push(stringify(doc.contents, ctx));
  }
  if (doc.directives?.docEnd) {
    if (doc.comment) {
      const cs = commentString(doc.comment);
      if (cs.includes(`
`)) {
        lines.push("...");
        lines.push(indentComment(cs, ""));
      } else {
        lines.push(`... ${cs}`);
      }
    } else {
      lines.push("...");
    }
  } else {
    let dc = doc.comment;
    if (dc && chompKeep)
      dc = dc.replace(/^\n+/, "");
    if (dc) {
      if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
        lines.push("");
      lines.push(indentComment(commentString(dc), ""));
    }
  }
  return lines.join(`
`) + `
`;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/doc/Document.js
class Document {
  constructor(value, replacer, options) {
    this.commentBefore = null;
    this.comment = null;
    this.errors = [];
    this.warnings = [];
    Object.defineProperty(this, NODE_TYPE, { value: DOC });
    let _replacer = null;
    if (typeof replacer === "function" || Array.isArray(replacer)) {
      _replacer = replacer;
    } else if (options === undefined && replacer) {
      options = replacer;
      replacer = undefined;
    }
    const opt = Object.assign({
      intAsBigInt: false,
      keepSourceTokens: false,
      logLevel: "warn",
      prettyErrors: true,
      strict: true,
      stringKeys: false,
      uniqueKeys: true,
      version: "1.2"
    }, options);
    this.options = opt;
    let { version } = opt;
    if (options?._directives) {
      this.directives = options._directives.atDocument();
      if (this.directives.yaml.explicit)
        version = this.directives.yaml.version;
    } else
      this.directives = new Directives({ version });
    this.setSchema(version, options);
    this.contents = value === undefined ? null : this.createNode(value, _replacer, options);
  }
  clone() {
    const copy = Object.create(Document.prototype, {
      [NODE_TYPE]: { value: DOC }
    });
    copy.commentBefore = this.commentBefore;
    copy.comment = this.comment;
    copy.errors = this.errors.slice();
    copy.warnings = this.warnings.slice();
    copy.options = Object.assign({}, this.options);
    if (this.directives)
      copy.directives = this.directives.clone();
    copy.schema = this.schema.clone();
    copy.contents = isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  add(value) {
    if (assertCollection(this.contents))
      this.contents.add(value);
  }
  addIn(path, value) {
    if (assertCollection(this.contents))
      this.contents.addIn(path, value);
  }
  createAlias(node, name) {
    if (!node.anchor) {
      const prev = anchorNames(this);
      node.anchor = !name || prev.has(name) ? findNewAnchor(name || "a", prev) : name;
    }
    return new Alias(node.anchor);
  }
  createNode(value, replacer, options) {
    let _replacer = undefined;
    if (typeof replacer === "function") {
      value = replacer.call({ "": value }, "", value);
      _replacer = replacer;
    } else if (Array.isArray(replacer)) {
      const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
      const asStr = replacer.filter(keyToStr).map(String);
      if (asStr.length > 0)
        replacer = replacer.concat(asStr);
      _replacer = replacer;
    } else if (options === undefined && replacer) {
      options = replacer;
      replacer = undefined;
    }
    const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
    const { onAnchor, setAnchors, sourceObjects } = createNodeAnchors(this, anchorPrefix || "a");
    const ctx = {
      aliasDuplicateObjects: aliasDuplicateObjects ?? true,
      keepUndefined: keepUndefined ?? false,
      onAnchor,
      onTagObj,
      replacer: _replacer,
      schema: this.schema,
      sourceObjects
    };
    const node = createNode(value, tag, ctx);
    if (flow && isCollection(node))
      node.flow = true;
    setAnchors();
    return node;
  }
  createPair(key, value, options = {}) {
    const k = this.createNode(key, null, options);
    const v = this.createNode(value, null, options);
    return new Pair(k, v);
  }
  delete(key) {
    return assertCollection(this.contents) ? this.contents.delete(key) : false;
  }
  deleteIn(path) {
    if (isEmptyPath(path)) {
      if (this.contents == null)
        return false;
      this.contents = null;
      return true;
    }
    return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
  }
  get(key, keepScalar) {
    return isCollection(this.contents) ? this.contents.get(key, keepScalar) : undefined;
  }
  getIn(path, keepScalar) {
    if (isEmptyPath(path))
      return !keepScalar && isScalar(this.contents) ? this.contents.value : this.contents;
    return isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : undefined;
  }
  has(key) {
    return isCollection(this.contents) ? this.contents.has(key) : false;
  }
  hasIn(path) {
    if (isEmptyPath(path))
      return this.contents !== undefined;
    return isCollection(this.contents) ? this.contents.hasIn(path) : false;
  }
  set(key, value) {
    if (this.contents == null) {
      this.contents = collectionFromPath(this.schema, [key], value);
    } else if (assertCollection(this.contents)) {
      this.contents.set(key, value);
    }
  }
  setIn(path, value) {
    if (isEmptyPath(path)) {
      this.contents = value;
    } else if (this.contents == null) {
      this.contents = collectionFromPath(this.schema, Array.from(path), value);
    } else if (assertCollection(this.contents)) {
      this.contents.setIn(path, value);
    }
  }
  setSchema(version, options = {}) {
    if (typeof version === "number")
      version = String(version);
    let opt;
    switch (version) {
      case "1.1":
        if (this.directives)
          this.directives.yaml.version = "1.1";
        else
          this.directives = new Directives({ version: "1.1" });
        opt = { resolveKnownTags: false, schema: "yaml-1.1" };
        break;
      case "1.2":
      case "next":
        if (this.directives)
          this.directives.yaml.version = version;
        else
          this.directives = new Directives({ version });
        opt = { resolveKnownTags: true, schema: "core" };
        break;
      case null:
        if (this.directives)
          delete this.directives;
        opt = null;
        break;
      default: {
        const sv = JSON.stringify(version);
        throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
      }
    }
    if (options.schema instanceof Object)
      this.schema = options.schema;
    else if (opt)
      this.schema = new Schema(Object.assign(opt, options));
    else
      throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
  }
  toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
    const ctx = {
      anchors: new Map,
      doc: this,
      keep: !json,
      mapAsMap: mapAsMap === true,
      mapKeyWarned: false,
      maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
    };
    const res = toJS(this.contents, jsonArg ?? "", ctx);
    if (typeof onAnchor === "function")
      for (const { count, res } of ctx.anchors.values())
        onAnchor(res, count);
    return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
  }
  toJSON(jsonArg, onAnchor) {
    return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
  }
  toString(options = {}) {
    if (this.errors.length > 0)
      throw new Error("Document with errors cannot be stringified");
    if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
      const s = JSON.stringify(options.indent);
      throw new Error(`"indent" option must be a positive integer, not ${s}`);
    }
    return stringifyDocument(this, options);
  }
}
function assertCollection(contents) {
  if (isCollection(contents))
    return true;
  throw new Error("Expected a YAML collection as document contents");
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/errors.js
class YAMLError extends Error {
  constructor(name, pos, code, message) {
    super();
    this.name = name;
    this.code = code;
    this.message = message;
    this.pos = pos;
  }
}

class YAMLParseError extends YAMLError {
  constructor(pos, code, message) {
    super("YAMLParseError", pos, code, message);
  }
}

class YAMLWarning extends YAMLError {
  constructor(pos, code, message) {
    super("YAMLWarning", pos, code, message);
  }
}
var prettifyError = (src, lc) => (error) => {
  if (error.pos[0] === -1)
    return;
  error.linePos = error.pos.map((pos) => lc.linePos(pos));
  const { line, col } = error.linePos[0];
  error.message += ` at line ${line}, column ${col}`;
  let ci = col - 1;
  let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
  if (ci >= 60 && lineStr.length > 80) {
    const trimStart = Math.min(ci - 39, lineStr.length - 79);
    lineStr = "…" + lineStr.substring(trimStart);
    ci -= trimStart - 1;
  }
  if (lineStr.length > 80)
    lineStr = lineStr.substring(0, 79) + "…";
  if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
    let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
    if (prev.length > 80)
      prev = prev.substring(0, 79) + `…
`;
    lineStr = prev + lineStr;
  }
  if (/[^ ]/.test(lineStr)) {
    let count = 1;
    const end = error.linePos[1];
    if (end?.line === line && end.col > col) {
      count = Math.max(1, Math.min(end.col - col, 80 - ci));
    }
    const pointer = " ".repeat(ci) + "^".repeat(count);
    error.message += `:

${lineStr}
${pointer}
`;
  }
};

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/resolve-props.js
function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
  let spaceBefore = false;
  let atNewline = startOnNewline;
  let hasSpace = startOnNewline;
  let comment = "";
  let commentSep = "";
  let hasNewline = false;
  let reqSpace = false;
  let tab = null;
  let anchor = null;
  let tag = null;
  let newlineAfterProp = null;
  let comma = null;
  let found = null;
  let start = null;
  for (const token of tokens) {
    if (reqSpace) {
      if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
        onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      reqSpace = false;
    }
    if (tab) {
      if (atNewline && token.type !== "comment" && token.type !== "newline") {
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      }
      tab = null;
    }
    switch (token.type) {
      case "space":
        if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("\t")) {
          tab = token;
        }
        hasSpace = true;
        break;
      case "comment": {
        if (!hasSpace)
          onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
        const cb = token.source.substring(1) || " ";
        if (!comment)
          comment = cb;
        else
          comment += commentSep + cb;
        commentSep = "";
        atNewline = false;
        break;
      }
      case "newline":
        if (atNewline) {
          if (comment)
            comment += token.source;
          else if (!found || indicator !== "seq-item-ind")
            spaceBefore = true;
        } else
          commentSep += token.source;
        atNewline = true;
        hasNewline = true;
        if (anchor || tag)
          newlineAfterProp = token;
        hasSpace = true;
        break;
      case "anchor":
        if (anchor)
          onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
        if (token.source.endsWith(":"))
          onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
        anchor = token;
        start ?? (start = token.offset);
        atNewline = false;
        hasSpace = false;
        reqSpace = true;
        break;
      case "tag": {
        if (tag)
          onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
        tag = token;
        start ?? (start = token.offset);
        atNewline = false;
        hasSpace = false;
        reqSpace = true;
        break;
      }
      case indicator:
        if (anchor || tag)
          onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
        if (found)
          onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
        found = token;
        atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
        hasSpace = false;
        break;
      case "comma":
        if (flow) {
          if (comma)
            onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
          comma = token;
          atNewline = false;
          hasSpace = false;
          break;
        }
      default:
        onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
        atNewline = false;
        hasSpace = false;
    }
  }
  const last = tokens[tokens.length - 1];
  const end = last ? last.offset + last.source.length : offset;
  if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
    onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
  }
  if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
    onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
  return {
    comma,
    found,
    spaceBefore,
    comment,
    hasNewline,
    anchor,
    tag,
    newlineAfterProp,
    end,
    start: start ?? end
  };
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/util-contains-newline.js
function containsNewline(key) {
  if (!key)
    return null;
  switch (key.type) {
    case "alias":
    case "scalar":
    case "double-quoted-scalar":
    case "single-quoted-scalar":
      if (key.source.includes(`
`))
        return true;
      if (key.end) {
        for (const st of key.end)
          if (st.type === "newline")
            return true;
      }
      return false;
    case "flow-collection":
      for (const it of key.items) {
        for (const st of it.start)
          if (st.type === "newline")
            return true;
        if (it.sep) {
          for (const st of it.sep)
            if (st.type === "newline")
              return true;
        }
        if (containsNewline(it.key) || containsNewline(it.value))
          return true;
      }
      return false;
    default:
      return true;
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/util-flow-indent-check.js
function flowIndentCheck(indent, fc, onError) {
  if (fc?.type === "flow-collection") {
    const end = fc.end[0];
    if (end.indent === indent && (end.source === "]" || end.source === "}") && containsNewline(fc)) {
      const msg = "Flow end indicator should be more indented than parent";
      onError(end, "BAD_INDENT", msg, true);
    }
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/util-map-includes.js
function mapIncludes(ctx, items, search) {
  const { uniqueKeys } = ctx.options;
  if (uniqueKeys === false)
    return false;
  const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || isScalar(a) && isScalar(b) && a.value === b.value;
  return items.some((pair) => isEqual(pair.key, search));
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/resolve-block-map.js
var startColMsg = "All mapping items must start at the same column";
function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
  const NodeClass = tag?.nodeClass ?? YAMLMap;
  const map = new NodeClass(ctx.schema);
  if (ctx.atRoot)
    ctx.atRoot = false;
  let offset = bm.offset;
  let commentEnd = null;
  for (const collItem of bm.items) {
    const { start, key, sep, value } = collItem;
    const keyProps = resolveProps(start, {
      indicator: "explicit-key-ind",
      next: key ?? sep?.[0],
      offset,
      onError,
      parentIndent: bm.indent,
      startOnNewline: true
    });
    const implicitKey = !keyProps.found;
    if (implicitKey) {
      if (key) {
        if (key.type === "block-seq")
          onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
        else if ("indent" in key && key.indent !== bm.indent)
          onError(offset, "BAD_INDENT", startColMsg);
      }
      if (!keyProps.anchor && !keyProps.tag && !sep) {
        commentEnd = keyProps.end;
        if (keyProps.comment) {
          if (map.comment)
            map.comment += `
` + keyProps.comment;
          else
            map.comment = keyProps.comment;
        }
        continue;
      }
      if (keyProps.newlineAfterProp || containsNewline(key)) {
        onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
      }
    } else if (keyProps.found?.indent !== bm.indent) {
      onError(offset, "BAD_INDENT", startColMsg);
    }
    ctx.atKey = true;
    const keyStart = keyProps.end;
    const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
    if (ctx.schema.compat)
      flowIndentCheck(bm.indent, key, onError);
    ctx.atKey = false;
    if (mapIncludes(ctx, map.items, keyNode))
      onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
    const valueProps = resolveProps(sep ?? [], {
      indicator: "map-value-ind",
      next: value,
      offset: keyNode.range[2],
      onError,
      parentIndent: bm.indent,
      startOnNewline: !key || key.type === "block-scalar"
    });
    offset = valueProps.end;
    if (valueProps.found) {
      if (implicitKey) {
        if (value?.type === "block-map" && !valueProps.hasNewline)
          onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
        if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
          onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
      }
      const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
      if (ctx.schema.compat)
        flowIndentCheck(bm.indent, value, onError);
      offset = valueNode.range[2];
      const pair = new Pair(keyNode, valueNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      map.items.push(pair);
    } else {
      if (implicitKey)
        onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
      if (valueProps.comment) {
        if (keyNode.comment)
          keyNode.comment += `
` + valueProps.comment;
        else
          keyNode.comment = valueProps.comment;
      }
      const pair = new Pair(keyNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      map.items.push(pair);
    }
  }
  if (commentEnd && commentEnd < offset)
    onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
  map.range = [bm.offset, offset, commentEnd ?? offset];
  return map;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/resolve-block-seq.js
function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
  const NodeClass = tag?.nodeClass ?? YAMLSeq;
  const seq = new NodeClass(ctx.schema);
  if (ctx.atRoot)
    ctx.atRoot = false;
  if (ctx.atKey)
    ctx.atKey = false;
  let offset = bs.offset;
  let commentEnd = null;
  for (const { start, value } of bs.items) {
    const props = resolveProps(start, {
      indicator: "seq-item-ind",
      next: value,
      offset,
      onError,
      parentIndent: bs.indent,
      startOnNewline: true
    });
    if (!props.found) {
      if (props.anchor || props.tag || value) {
        if (value?.type === "block-seq")
          onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
        else
          onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
      } else {
        commentEnd = props.end;
        if (props.comment)
          seq.comment = props.comment;
        continue;
      }
    }
    const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
    if (ctx.schema.compat)
      flowIndentCheck(bs.indent, value, onError);
    offset = node.range[2];
    seq.items.push(node);
  }
  seq.range = [bs.offset, offset, commentEnd ?? offset];
  return seq;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/resolve-end.js
function resolveEnd(end, offset, reqSpace, onError) {
  let comment = "";
  if (end) {
    let hasSpace = false;
    let sep = "";
    for (const token of end) {
      const { source, type } = token;
      switch (type) {
        case "space":
          hasSpace = true;
          break;
        case "comment": {
          if (reqSpace && !hasSpace)
            onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
          const cb = source.substring(1) || " ";
          if (!comment)
            comment = cb;
          else
            comment += sep + cb;
          sep = "";
          break;
        }
        case "newline":
          if (comment)
            sep += source;
          hasSpace = true;
          break;
        default:
          onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
      }
      offset += source.length;
    }
  }
  return { comment, offset };
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/resolve-flow-collection.js
var blockMsg = "Block collections are not allowed within flow collections";
var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
  const isMap = fc.start.source === "{";
  const fcName = isMap ? "flow map" : "flow sequence";
  const NodeClass = tag?.nodeClass ?? (isMap ? YAMLMap : YAMLSeq);
  const coll = new NodeClass(ctx.schema);
  coll.flow = true;
  const atRoot = ctx.atRoot;
  if (atRoot)
    ctx.atRoot = false;
  if (ctx.atKey)
    ctx.atKey = false;
  let offset = fc.offset + fc.start.source.length;
  for (let i = 0;i < fc.items.length; ++i) {
    const collItem = fc.items[i];
    const { start, key, sep, value } = collItem;
    const props = resolveProps(start, {
      flow: fcName,
      indicator: "explicit-key-ind",
      next: key ?? sep?.[0],
      offset,
      onError,
      parentIndent: fc.indent,
      startOnNewline: false
    });
    if (!props.found) {
      if (!props.anchor && !props.tag && !sep && !value) {
        if (i === 0 && props.comma)
          onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        else if (i < fc.items.length - 1)
          onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
        if (props.comment) {
          if (coll.comment)
            coll.comment += `
` + props.comment;
          else
            coll.comment = props.comment;
        }
        offset = props.end;
        continue;
      }
      if (!isMap && ctx.options.strict && containsNewline(key))
        onError(key, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
    }
    if (i === 0) {
      if (props.comma)
        onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
    } else {
      if (!props.comma)
        onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
      if (props.comment) {
        let prevItemComment = "";
        loop:
          for (const st of start) {
            switch (st.type) {
              case "comma":
              case "space":
                break;
              case "comment":
                prevItemComment = st.source.substring(1);
                break loop;
              default:
                break loop;
            }
          }
        if (prevItemComment) {
          let prev = coll.items[coll.items.length - 1];
          if (isPair(prev))
            prev = prev.value ?? prev.key;
          if (prev.comment)
            prev.comment += `
` + prevItemComment;
          else
            prev.comment = prevItemComment;
          props.comment = props.comment.substring(prevItemComment.length + 1);
        }
      }
    }
    if (!isMap && !sep && !props.found) {
      const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
      coll.items.push(valueNode);
      offset = valueNode.range[2];
      if (isBlock(value))
        onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
    } else {
      ctx.atKey = true;
      const keyStart = props.end;
      const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
      if (isBlock(key))
        onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
      ctx.atKey = false;
      const valueProps = resolveProps(sep ?? [], {
        flow: fcName,
        indicator: "map-value-ind",
        next: value,
        offset: keyNode.range[2],
        onError,
        parentIndent: fc.indent,
        startOnNewline: false
      });
      if (valueProps.found) {
        if (!isMap && !props.found && ctx.options.strict) {
          if (sep)
            for (const st of sep) {
              if (st === valueProps.found)
                break;
              if (st.type === "newline") {
                onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                break;
              }
            }
          if (props.start < valueProps.found.offset - 1024)
            onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
        }
      } else if (value) {
        if ("source" in value && value.source?.[0] === ":")
          onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
        else
          onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
      }
      const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
      if (valueNode) {
        if (isBlock(value))
          onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
      } else if (valueProps.comment) {
        if (keyNode.comment)
          keyNode.comment += `
` + valueProps.comment;
        else
          keyNode.comment = valueProps.comment;
      }
      const pair = new Pair(keyNode, valueNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      if (isMap) {
        const map = coll;
        if (mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        map.items.push(pair);
      } else {
        const map = new YAMLMap(ctx.schema);
        map.flow = true;
        map.items.push(pair);
        const endRange = (valueNode ?? keyNode).range;
        map.range = [keyNode.range[0], endRange[1], endRange[2]];
        coll.items.push(map);
      }
      offset = valueNode ? valueNode.range[2] : valueProps.end;
    }
  }
  const expectedEnd = isMap ? "}" : "]";
  const [ce, ...ee] = fc.end;
  let cePos = offset;
  if (ce?.source === expectedEnd)
    cePos = ce.offset + ce.source.length;
  else {
    const name = fcName[0].toUpperCase() + fcName.substring(1);
    const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
    onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
    if (ce && ce.source.length !== 1)
      ee.unshift(ce);
  }
  if (ee.length > 0) {
    const end = resolveEnd(ee, cePos, ctx.options.strict, onError);
    if (end.comment) {
      if (coll.comment)
        coll.comment += `
` + end.comment;
      else
        coll.comment = end.comment;
    }
    coll.range = [fc.offset, cePos, end.offset];
  } else {
    coll.range = [fc.offset, cePos, cePos];
  }
  return coll;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/compose-collection.js
function resolveCollection(CN, ctx, token, onError, tagName, tag) {
  const coll = token.type === "block-map" ? resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection(CN, ctx, token, onError, tag);
  const Coll = coll.constructor;
  if (tagName === "!" || tagName === Coll.tagName) {
    coll.tag = Coll.tagName;
    return coll;
  }
  if (tagName)
    coll.tag = tagName;
  return coll;
}
function composeCollection(CN, ctx, token, props, onError) {
  const tagToken = props.tag;
  const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
  if (token.type === "block-seq") {
    const { anchor, newlineAfterProp: nl } = props;
    const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
    if (lastProp && (!nl || nl.offset < lastProp.offset)) {
      const message = "Missing newline after block sequence props";
      onError(lastProp, "MISSING_CHAR", message);
    }
  }
  const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
  if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.tagName && expType === "seq") {
    return resolveCollection(CN, ctx, token, onError, tagName);
  }
  let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
  if (!tag) {
    const kt = ctx.schema.knownTags[tagName];
    if (kt?.collection === expType) {
      ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
      tag = kt;
    } else {
      if (kt) {
        onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
      } else {
        onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
      }
      return resolveCollection(CN, ctx, token, onError, tagName);
    }
  }
  const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
  const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
  const node = isNode(res) ? res : new Scalar(res);
  node.range = coll.range;
  node.tag = tagName;
  if (tag?.format)
    node.format = tag.format;
  return node;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/resolve-block-scalar.js
function resolveBlockScalar(ctx, scalar, onError) {
  const start = scalar.offset;
  const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
  if (!header)
    return { value: "", type: null, comment: "", range: [start, start, start] };
  const type = header.mode === ">" ? Scalar.BLOCK_FOLDED : Scalar.BLOCK_LITERAL;
  const lines = scalar.source ? splitLines2(scalar.source) : [];
  let chompStart = lines.length;
  for (let i = lines.length - 1;i >= 0; --i) {
    const content = lines[i][1];
    if (content === "" || content === "\r")
      chompStart = i;
    else
      break;
  }
  if (chompStart === 0) {
    const value = header.chomp === "+" && lines.length > 0 ? `
`.repeat(Math.max(1, lines.length - 1)) : "";
    let end = start + header.length;
    if (scalar.source)
      end += scalar.source.length;
    return { value, type, comment: header.comment, range: [start, end, end] };
  }
  let trimIndent = scalar.indent + header.indent;
  let offset = scalar.offset + header.length;
  let contentStart = 0;
  for (let i = 0;i < chompStart; ++i) {
    const [indent, content] = lines[i];
    if (content === "" || content === "\r") {
      if (header.indent === 0 && indent.length > trimIndent)
        trimIndent = indent.length;
    } else {
      if (indent.length < trimIndent) {
        const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
        onError(offset + indent.length, "MISSING_CHAR", message);
      }
      if (header.indent === 0)
        trimIndent = indent.length;
      contentStart = i;
      if (trimIndent === 0 && !ctx.atRoot) {
        const message = "Block scalar values in collections must be indented";
        onError(offset, "BAD_INDENT", message);
      }
      break;
    }
    offset += indent.length + content.length + 1;
  }
  for (let i = lines.length - 1;i >= chompStart; --i) {
    if (lines[i][0].length > trimIndent)
      chompStart = i + 1;
  }
  let value = "";
  let sep = "";
  let prevMoreIndented = false;
  for (let i = 0;i < contentStart; ++i)
    value += lines[i][0].slice(trimIndent) + `
`;
  for (let i = contentStart;i < chompStart; ++i) {
    let [indent, content] = lines[i];
    offset += indent.length + content.length + 1;
    const crlf = content[content.length - 1] === "\r";
    if (crlf)
      content = content.slice(0, -1);
    if (content && indent.length < trimIndent) {
      const src = header.indent ? "explicit indentation indicator" : "first line";
      const message = `Block scalar lines must not be less indented than their ${src}`;
      onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
      indent = "";
    }
    if (type === Scalar.BLOCK_LITERAL) {
      value += sep + indent.slice(trimIndent) + content;
      sep = `
`;
    } else if (indent.length > trimIndent || content[0] === "\t") {
      if (sep === " ")
        sep = `
`;
      else if (!prevMoreIndented && sep === `
`)
        sep = `

`;
      value += sep + indent.slice(trimIndent) + content;
      sep = `
`;
      prevMoreIndented = true;
    } else if (content === "") {
      if (sep === `
`)
        value += `
`;
      else
        sep = `
`;
    } else {
      value += sep + content;
      sep = " ";
      prevMoreIndented = false;
    }
  }
  switch (header.chomp) {
    case "-":
      break;
    case "+":
      for (let i = chompStart;i < lines.length; ++i)
        value += `
` + lines[i][0].slice(trimIndent);
      if (value[value.length - 1] !== `
`)
        value += `
`;
      break;
    default:
      value += `
`;
  }
  const end = start + header.length + scalar.source.length;
  return { value, type, comment: header.comment, range: [start, end, end] };
}
function parseBlockScalarHeader({ offset, props }, strict, onError) {
  if (props[0].type !== "block-scalar-header") {
    onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
    return null;
  }
  const { source } = props[0];
  const mode = source[0];
  let indent = 0;
  let chomp = "";
  let error = -1;
  for (let i = 1;i < source.length; ++i) {
    const ch = source[i];
    if (!chomp && (ch === "-" || ch === "+"))
      chomp = ch;
    else {
      const n = Number(ch);
      if (!indent && n)
        indent = n;
      else if (error === -1)
        error = offset + i;
    }
  }
  if (error !== -1)
    onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
  let hasSpace = false;
  let comment = "";
  let length = source.length;
  for (let i = 1;i < props.length; ++i) {
    const token = props[i];
    switch (token.type) {
      case "space":
        hasSpace = true;
      case "newline":
        length += token.source.length;
        break;
      case "comment":
        if (strict && !hasSpace) {
          const message = "Comments must be separated from other tokens by white space characters";
          onError(token, "MISSING_CHAR", message);
        }
        length += token.source.length;
        comment = token.source.substring(1);
        break;
      case "error":
        onError(token, "UNEXPECTED_TOKEN", token.message);
        length += token.source.length;
        break;
      default: {
        const message = `Unexpected token in block scalar header: ${token.type}`;
        onError(token, "UNEXPECTED_TOKEN", message);
        const ts = token.source;
        if (ts && typeof ts === "string")
          length += ts.length;
      }
    }
  }
  return { mode, indent, chomp, comment, length };
}
function splitLines2(source) {
  const split = source.split(/\n( *)/);
  const first = split[0];
  const m = first.match(/^( *)/);
  const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
  const lines = [line0];
  for (let i = 1;i < split.length; i += 2)
    lines.push([split[i], split[i + 1]]);
  return lines;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/resolve-flow-scalar.js
function resolveFlowScalar(scalar, strict, onError) {
  const { offset, type, source, end } = scalar;
  let _type;
  let value;
  const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
  switch (type) {
    case "scalar":
      _type = Scalar.PLAIN;
      value = plainValue(source, _onError);
      break;
    case "single-quoted-scalar":
      _type = Scalar.QUOTE_SINGLE;
      value = singleQuotedValue(source, _onError);
      break;
    case "double-quoted-scalar":
      _type = Scalar.QUOTE_DOUBLE;
      value = doubleQuotedValue(source, _onError);
      break;
    default:
      onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
      return {
        value: "",
        type: null,
        comment: "",
        range: [offset, offset + source.length, offset + source.length]
      };
  }
  const valueEnd = offset + source.length;
  const re = resolveEnd(end, valueEnd, strict, onError);
  return {
    value,
    type: _type,
    comment: re.comment,
    range: [offset, valueEnd, re.offset]
  };
}
function plainValue(source, onError) {
  let badChar = "";
  switch (source[0]) {
    case "\t":
      badChar = "a tab character";
      break;
    case ",":
      badChar = "flow indicator character ,";
      break;
    case "%":
      badChar = "directive indicator character %";
      break;
    case "|":
    case ">": {
      badChar = `block scalar indicator ${source[0]}`;
      break;
    }
    case "@":
    case "`": {
      badChar = `reserved character ${source[0]}`;
      break;
    }
  }
  if (badChar)
    onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
  return unfoldLines(source);
}
function singleQuotedValue(source, onError) {
  if (source[source.length - 1] !== "'" || source.length === 1)
    onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
  return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
}
function unfoldLines(source) {
  const line = /(.*?)\r?\n/sy;
  let match = line.exec(source);
  if (!match)
    return source;
  let trimEnd, trimBoth;
  try {
    trimEnd = new RegExp("(?<![ \t])[ \t]+$");
    trimBoth = new RegExp("^[ \t]+|(?<![ \t])[ \t]+$", "g");
  } catch {
    trimEnd = /[ \t]+$/;
    trimBoth = /^[ \t]+|[ \t]+$/g;
  }
  let res = match[1].replace(trimEnd, "");
  let sep = " ";
  let pos = line.lastIndex;
  while (match = line.exec(source)) {
    const lm = match[1].replace(trimBoth, "");
    if (lm === "") {
      if (sep === `
`)
        res += sep;
      else
        sep = `
`;
    } else {
      res += sep + lm;
      sep = " ";
    }
    pos = line.lastIndex;
  }
  const last = /[ \t]*(.*)/sy;
  last.lastIndex = pos;
  match = last.exec(source);
  return res + sep + (match?.[1] ?? "");
}
function doubleQuotedValue(source, onError) {
  let res = "";
  for (let i = 1;i < source.length - 1; ++i) {
    const ch = source[i];
    if (ch === "\r" && source[i + 1] === `
`)
      continue;
    if (ch === `
`) {
      const { fold, offset } = foldNewline(source, i);
      res += fold;
      i = offset;
    } else if (ch === "\\") {
      let next = source[++i];
      const cc = escapeCodes[next];
      if (cc)
        res += cc;
      else if (next === `
`) {
        next = source[i + 1];
        while (next === " " || next === "\t")
          next = source[++i + 1];
      } else if (next === "\r" && source[i + 1] === `
`) {
        next = source[++i + 1];
        while (next === " " || next === "\t")
          next = source[++i + 1];
      } else if (next === "x" || next === "u" || next === "U") {
        const length = next === "x" ? 2 : next === "u" ? 4 : 8;
        res += parseCharCode(source, i + 1, length, onError);
        i += length;
      } else {
        const raw = source.substr(i - 1, 2);
        onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        res += raw;
      }
    } else if (ch === " " || ch === "\t") {
      const wsStart = i;
      let next = source[i + 1];
      while (next === " " || next === "\t")
        next = source[++i + 1];
      if (next !== `
` && !(next === "\r" && source[i + 2] === `
`))
        res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
    } else {
      res += ch;
    }
  }
  if (source[source.length - 1] !== '"' || source.length === 1)
    onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
  return res;
}
function foldNewline(source, offset) {
  let fold = "";
  let ch = source[offset + 1];
  while (ch === " " || ch === "\t" || ch === `
` || ch === "\r") {
    if (ch === "\r" && source[offset + 2] !== `
`)
      break;
    if (ch === `
`)
      fold += `
`;
    offset += 1;
    ch = source[offset + 1];
  }
  if (!fold)
    fold = " ";
  return { fold, offset };
}
var escapeCodes = {
  "0": "\x00",
  a: "\x07",
  b: "\b",
  e: "\x1B",
  f: "\f",
  n: `
`,
  r: "\r",
  t: "\t",
  v: "\v",
  N: "",
  _: " ",
  L: "\u2028",
  P: "\u2029",
  " ": " ",
  '"': '"',
  "/": "/",
  "\\": "\\",
  "\t": "\t"
};
function parseCharCode(source, offset, length, onError) {
  const cc = source.substr(offset, length);
  const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
  const code = ok ? parseInt(cc, 16) : NaN;
  try {
    return String.fromCodePoint(code);
  } catch {
    const raw = source.substr(offset - 2, length + 2);
    onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
    return raw;
  }
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/compose-scalar.js
function composeScalar(ctx, token, tagToken, onError) {
  const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar(ctx, token, onError) : resolveFlowScalar(token, ctx.options.strict, onError);
  const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
  let tag;
  if (ctx.options.stringKeys && ctx.atKey) {
    tag = ctx.schema[SCALAR];
  } else if (tagName)
    tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
  else if (token.type === "scalar")
    tag = findScalarTagByTest(ctx, value, token, onError);
  else
    tag = ctx.schema[SCALAR];
  let scalar;
  try {
    const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
    scalar = isScalar(res) ? res : new Scalar(res);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
    scalar = new Scalar(value);
  }
  scalar.range = range;
  scalar.source = value;
  if (type)
    scalar.type = type;
  if (tagName)
    scalar.tag = tagName;
  if (tag.format)
    scalar.format = tag.format;
  if (comment)
    scalar.comment = comment;
  return scalar;
}
function findScalarTagByName(schema, value, tagName, tagToken, onError) {
  if (tagName === "!")
    return schema[SCALAR];
  const matchWithTest = [];
  for (const tag of schema.tags) {
    if (!tag.collection && tag.tag === tagName) {
      if (tag.default && tag.test)
        matchWithTest.push(tag);
      else
        return tag;
    }
  }
  for (const tag of matchWithTest)
    if (tag.test?.test(value))
      return tag;
  const kt = schema.knownTags[tagName];
  if (kt && !kt.collection) {
    schema.tags.push(Object.assign({}, kt, { default: false, test: undefined }));
    return kt;
  }
  onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
  return schema[SCALAR];
}
function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
  const tag = schema.tags.find((tag) => (tag.default === true || atKey && tag.default === "key") && tag.test?.test(value)) || schema[SCALAR];
  if (schema.compat) {
    const compat = schema.compat.find((tag) => tag.default && tag.test?.test(value)) ?? schema[SCALAR];
    if (tag.tag !== compat.tag) {
      const ts = directives.tagString(tag.tag);
      const cs = directives.tagString(compat.tag);
      const msg = `Value may be parsed as either ${ts} or ${cs}`;
      onError(token, "TAG_RESOLVE_FAILED", msg, true);
    }
  }
  return tag;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/util-empty-scalar-position.js
function emptyScalarPosition(offset, before, pos) {
  if (before) {
    pos ?? (pos = before.length);
    for (let i = pos - 1;i >= 0; --i) {
      let st = before[i];
      switch (st.type) {
        case "space":
        case "comment":
        case "newline":
          offset -= st.source.length;
          continue;
      }
      st = before[++i];
      while (st?.type === "space") {
        offset += st.source.length;
        st = before[++i];
      }
      break;
    }
  }
  return offset;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/compose-node.js
var CN = { composeNode, composeEmptyNode };
function composeNode(ctx, token, props, onError) {
  const atKey = ctx.atKey;
  const { spaceBefore, comment, anchor, tag } = props;
  let node;
  let isSrcToken = true;
  switch (token.type) {
    case "alias":
      node = composeAlias(ctx, token, onError);
      if (anchor || tag)
        onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
      break;
    case "scalar":
    case "single-quoted-scalar":
    case "double-quoted-scalar":
    case "block-scalar":
      node = composeScalar(ctx, token, tag, onError);
      if (anchor)
        node.anchor = anchor.source.substring(1);
      break;
    case "block-map":
    case "block-seq":
    case "flow-collection":
      try {
        node = composeCollection(CN, ctx, token, props, onError);
        if (anchor)
          node.anchor = anchor.source.substring(1);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        onError(token, "RESOURCE_EXHAUSTION", message);
      }
      break;
    default: {
      const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
      onError(token, "UNEXPECTED_TOKEN", message);
      isSrcToken = false;
    }
  }
  node ?? (node = composeEmptyNode(ctx, token.offset, undefined, null, props, onError));
  if (anchor && node.anchor === "")
    onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
  if (atKey && ctx.options.stringKeys && (!isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
    const msg = "With stringKeys, all keys must be strings";
    onError(tag ?? token, "NON_STRING_KEY", msg);
  }
  if (spaceBefore)
    node.spaceBefore = true;
  if (comment) {
    if (token.type === "scalar" && token.source === "")
      node.comment = comment;
    else
      node.commentBefore = comment;
  }
  if (ctx.options.keepSourceTokens && isSrcToken)
    node.srcToken = token;
  return node;
}
function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
  const token = {
    type: "scalar",
    offset: emptyScalarPosition(offset, before, pos),
    indent: -1,
    source: ""
  };
  const node = composeScalar(ctx, token, tag, onError);
  if (anchor) {
    node.anchor = anchor.source.substring(1);
    if (node.anchor === "")
      onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
  }
  if (spaceBefore)
    node.spaceBefore = true;
  if (comment) {
    node.comment = comment;
    node.range[2] = end;
  }
  return node;
}
function composeAlias({ options }, { offset, source, end }, onError) {
  const alias = new Alias(source.substring(1));
  if (alias.source === "")
    onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
  if (alias.source.endsWith(":"))
    onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
  const valueEnd = offset + source.length;
  const re = resolveEnd(end, valueEnd, options.strict, onError);
  alias.range = [offset, valueEnd, re.offset];
  if (re.comment)
    alias.comment = re.comment;
  return alias;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/compose-doc.js
function composeDoc(options, directives, { offset, start, value, end }, onError) {
  const opts = Object.assign({ _directives: directives }, options);
  const doc = new Document(undefined, opts);
  const ctx = {
    atKey: false,
    atRoot: true,
    directives: doc.directives,
    options: doc.options,
    schema: doc.schema
  };
  const props = resolveProps(start, {
    indicator: "doc-start",
    next: value ?? end?.[0],
    offset,
    onError,
    parentIndent: 0,
    startOnNewline: true
  });
  if (props.found) {
    doc.directives.docStart = true;
    if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
      onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
  }
  doc.contents = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
  const contentEnd = doc.contents.range[2];
  const re = resolveEnd(end, contentEnd, false, onError);
  if (re.comment)
    doc.comment = re.comment;
  doc.range = [offset, contentEnd, re.offset];
  return doc;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/compose/composer.js
function getErrorPos(src) {
  if (typeof src === "number")
    return [src, src + 1];
  if (Array.isArray(src))
    return src.length === 2 ? src : [src[0], src[1]];
  const { offset, source } = src;
  return [offset, offset + (typeof source === "string" ? source.length : 1)];
}
function parsePrelude(prelude) {
  let comment = "";
  let atComment = false;
  let afterEmptyLine = false;
  for (let i = 0;i < prelude.length; ++i) {
    const source = prelude[i];
    switch (source[0]) {
      case "#":
        comment += (comment === "" ? "" : afterEmptyLine ? `

` : `
`) + (source.substring(1) || " ");
        atComment = true;
        afterEmptyLine = false;
        break;
      case "%":
        if (prelude[i + 1]?.[0] !== "#")
          i += 1;
        atComment = false;
        break;
      default:
        if (!atComment)
          afterEmptyLine = true;
        atComment = false;
    }
  }
  return { comment, afterEmptyLine };
}

class Composer {
  constructor(options = {}) {
    this.doc = null;
    this.atDirectives = false;
    this.prelude = [];
    this.errors = [];
    this.warnings = [];
    this.onError = (source, code, message, warning) => {
      const pos = getErrorPos(source);
      if (warning)
        this.warnings.push(new YAMLWarning(pos, code, message));
      else
        this.errors.push(new YAMLParseError(pos, code, message));
    };
    this.directives = new Directives({ version: options.version || "1.2" });
    this.options = options;
  }
  decorate(doc, afterDoc) {
    const { comment, afterEmptyLine } = parsePrelude(this.prelude);
    if (comment) {
      const dc = doc.contents;
      if (afterDoc) {
        doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
      } else if (afterEmptyLine || doc.directives.docStart || !dc) {
        doc.commentBefore = comment;
      } else if (isCollection(dc) && !dc.flow && dc.items.length > 0) {
        let it = dc.items[0];
        if (isPair(it))
          it = it.key;
        const cb = it.commentBefore;
        it.commentBefore = cb ? `${comment}
${cb}` : comment;
      } else {
        const cb = dc.commentBefore;
        dc.commentBefore = cb ? `${comment}
${cb}` : comment;
      }
    }
    if (afterDoc) {
      for (let i = 0;i < this.errors.length; ++i)
        doc.errors.push(this.errors[i]);
      for (let i = 0;i < this.warnings.length; ++i)
        doc.warnings.push(this.warnings[i]);
    } else {
      doc.errors = this.errors;
      doc.warnings = this.warnings;
    }
    this.prelude = [];
    this.errors = [];
    this.warnings = [];
  }
  streamInfo() {
    return {
      comment: parsePrelude(this.prelude).comment,
      directives: this.directives,
      errors: this.errors,
      warnings: this.warnings
    };
  }
  *compose(tokens, forceDoc = false, endOffset = -1) {
    for (const token of tokens)
      yield* this.next(token);
    yield* this.end(forceDoc, endOffset);
  }
  *next(token) {
    switch (token.type) {
      case "directive":
        this.directives.add(token.source, (offset, message, warning) => {
          const pos = getErrorPos(token);
          pos[0] += offset;
          this.onError(pos, "BAD_DIRECTIVE", message, warning);
        });
        this.prelude.push(token.source);
        this.atDirectives = true;
        break;
      case "document": {
        const doc = composeDoc(this.options, this.directives, token, this.onError);
        if (this.atDirectives && !doc.directives.docStart)
          this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
        this.decorate(doc, false);
        if (this.doc)
          yield this.doc;
        this.doc = doc;
        this.atDirectives = false;
        break;
      }
      case "byte-order-mark":
      case "space":
        break;
      case "comment":
      case "newline":
        this.prelude.push(token.source);
        break;
      case "error": {
        const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
        const error = new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
        if (this.atDirectives || !this.doc)
          this.errors.push(error);
        else
          this.doc.errors.push(error);
        break;
      }
      case "doc-end": {
        if (!this.doc) {
          const msg = "Unexpected doc-end without preceding document";
          this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
          break;
        }
        this.doc.directives.docEnd = true;
        const end = resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
        this.decorate(this.doc, true);
        if (end.comment) {
          const dc = this.doc.comment;
          this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
        }
        this.doc.range[2] = end.offset;
        break;
      }
      default:
        this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
    }
  }
  *end(forceDoc = false, endOffset = -1) {
    if (this.doc) {
      this.decorate(this.doc, true);
      yield this.doc;
      this.doc = null;
    } else if (forceDoc) {
      const opts = Object.assign({ _directives: this.directives }, this.options);
      const doc = new Document(undefined, opts);
      if (this.atDirectives)
        this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
      doc.range = [0, endOffset, endOffset];
      this.decorate(doc, false);
      yield doc;
    }
  }
}
// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/parse/cst-visit.js
var BREAK2 = /* @__PURE__ */ Symbol("break visit");
var SKIP2 = /* @__PURE__ */ Symbol("skip children");
var REMOVE2 = /* @__PURE__ */ Symbol("remove item");
function visit2(cst, visitor) {
  if ("type" in cst && cst.type === "document")
    cst = { start: cst.start, value: cst.value };
  _visit(Object.freeze([]), cst, visitor);
}
visit2.BREAK = BREAK2;
visit2.SKIP = SKIP2;
visit2.REMOVE = REMOVE2;
visit2.itemAtPath = (cst, path) => {
  let item = cst;
  for (const [field, index] of path) {
    const tok = item?.[field];
    if (tok && "items" in tok) {
      item = tok.items[index];
    } else
      return;
  }
  return item;
};
visit2.parentCollection = (cst, path) => {
  const parent = visit2.itemAtPath(cst, path.slice(0, -1));
  const field = path[path.length - 1][0];
  const coll = parent?.[field];
  if (coll && "items" in coll)
    return coll;
  throw new Error("Parent collection not found");
};
function _visit(path, item, visitor) {
  let ctrl = visitor(item, path);
  if (typeof ctrl === "symbol")
    return ctrl;
  for (const field of ["key", "value"]) {
    const token = item[field];
    if (token && "items" in token) {
      for (let i = 0;i < token.items.length; ++i) {
        const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK2)
          return BREAK2;
        else if (ci === REMOVE2) {
          token.items.splice(i, 1);
          i -= 1;
        }
      }
      if (typeof ctrl === "function" && field === "key")
        ctrl = ctrl(item, path);
    }
  }
  return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/parse/cst.js
var BOM = "\uFEFF";
var DOCUMENT = "\x02";
var FLOW_END = "\x18";
var SCALAR2 = "\x1F";
function tokenType(source) {
  switch (source) {
    case BOM:
      return "byte-order-mark";
    case DOCUMENT:
      return "doc-mode";
    case FLOW_END:
      return "flow-error-end";
    case SCALAR2:
      return "scalar";
    case "---":
      return "doc-start";
    case "...":
      return "doc-end";
    case "":
    case `
`:
    case `\r
`:
      return "newline";
    case "-":
      return "seq-item-ind";
    case "?":
      return "explicit-key-ind";
    case ":":
      return "map-value-ind";
    case "{":
      return "flow-map-start";
    case "}":
      return "flow-map-end";
    case "[":
      return "flow-seq-start";
    case "]":
      return "flow-seq-end";
    case ",":
      return "comma";
  }
  switch (source[0]) {
    case " ":
    case "\t":
      return "space";
    case "#":
      return "comment";
    case "%":
      return "directive-line";
    case "*":
      return "alias";
    case "&":
      return "anchor";
    case "!":
      return "tag";
    case "'":
      return "single-quoted-scalar";
    case '"':
      return "double-quoted-scalar";
    case "|":
    case ">":
      return "block-scalar-header";
  }
  return null;
}

// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/parse/lexer.js
function isEmpty(ch) {
  switch (ch) {
    case undefined:
    case " ":
    case `
`:
    case "\r":
    case "\t":
      return true;
    default:
      return false;
  }
}
var hexDigits = new Set("0123456789ABCDEFabcdef");
var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
var flowIndicatorChars = new Set(",[]{}");
var invalidAnchorChars = new Set(` ,[]{}
\r	`);
var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);

class Lexer {
  constructor() {
    this.atEnd = false;
    this.blockScalarIndent = -1;
    this.blockScalarKeep = false;
    this.buffer = "";
    this.flowKey = false;
    this.flowLevel = 0;
    this.indentNext = 0;
    this.indentValue = 0;
    this.lineEndPos = null;
    this.next = null;
    this.pos = 0;
  }
  *lex(source, incomplete = false) {
    if (source) {
      if (typeof source !== "string")
        throw TypeError("source is not a string");
      this.buffer = this.buffer ? this.buffer + source : source;
      this.lineEndPos = null;
    }
    this.atEnd = !incomplete;
    let next = this.next ?? "stream";
    while (next && (incomplete || this.hasChars(1)))
      next = yield* this.parseNext(next);
  }
  atLineEnd() {
    let i = this.pos;
    let ch = this.buffer[i];
    while (ch === " " || ch === "\t")
      ch = this.buffer[++i];
    if (!ch || ch === "#" || ch === `
`)
      return true;
    if (ch === "\r")
      return this.buffer[i + 1] === `
`;
    return false;
  }
  charAt(n) {
    return this.buffer[this.pos + n];
  }
  continueScalar(offset) {
    let ch = this.buffer[offset];
    if (this.indentNext > 0) {
      let indent = 0;
      while (ch === " ")
        ch = this.buffer[++indent + offset];
      if (ch === "\r") {
        const next = this.buffer[indent + offset + 1];
        if (next === `
` || !next && !this.atEnd)
          return offset + indent + 1;
      }
      return ch === `
` || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
    }
    if (ch === "-" || ch === ".") {
      const dt = this.buffer.substr(offset, 3);
      if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
        return -1;
    }
    return offset;
  }
  getLine() {
    let end = this.lineEndPos;
    if (typeof end !== "number" || end !== -1 && end < this.pos) {
      end = this.buffer.indexOf(`
`, this.pos);
      this.lineEndPos = end;
    }
    if (end === -1)
      return this.atEnd ? this.buffer.substring(this.pos) : null;
    if (this.buffer[end - 1] === "\r")
      end -= 1;
    return this.buffer.substring(this.pos, end);
  }
  hasChars(n) {
    return this.pos + n <= this.buffer.length;
  }
  setNext(state) {
    this.buffer = this.buffer.substring(this.pos);
    this.pos = 0;
    this.lineEndPos = null;
    this.next = state;
    return null;
  }
  peek(n) {
    return this.buffer.substr(this.pos, n);
  }
  *parseNext(next) {
    switch (next) {
      case "stream":
        return yield* this.parseStream();
      case "line-start":
        return yield* this.parseLineStart();
      case "block-start":
        return yield* this.parseBlockStart();
      case "doc":
        return yield* this.parseDocument();
      case "flow":
        return yield* this.parseFlowCollection();
      case "quoted-scalar":
        return yield* this.parseQuotedScalar();
      case "block-scalar":
        return yield* this.parseBlockScalar();
      case "plain-scalar":
        return yield* this.parsePlainScalar();
    }
  }
  *parseStream() {
    let line = this.getLine();
    if (line === null)
      return this.setNext("stream");
    if (line[0] === BOM) {
      yield* this.pushCount(1);
      line = line.substring(1);
    }
    if (line[0] === "%") {
      let dirEnd = line.length;
      let cs = line.indexOf("#");
      while (cs !== -1) {
        const ch = line[cs - 1];
        if (ch === " " || ch === "\t") {
          dirEnd = cs - 1;
          break;
        } else {
          cs = line.indexOf("#", cs + 1);
        }
      }
      while (true) {
        const ch = line[dirEnd - 1];
        if (ch === " " || ch === "\t")
          dirEnd -= 1;
        else
          break;
      }
      const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
      yield* this.pushCount(line.length - n);
      this.pushNewline();
      return "stream";
    }
    if (this.atLineEnd()) {
      const sp = yield* this.pushSpaces(true);
      yield* this.pushCount(line.length - sp);
      yield* this.pushNewline();
      return "stream";
    }
    yield DOCUMENT;
    return yield* this.parseLineStart();
  }
  *parseLineStart() {
    const ch = this.charAt(0);
    if (!ch && !this.atEnd)
      return this.setNext("line-start");
    if (ch === "-" || ch === ".") {
      if (!this.atEnd && !this.hasChars(4))
        return this.setNext("line-start");
      const s = this.peek(3);
      if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
        yield* this.pushCount(3);
        this.indentValue = 0;
        this.indentNext = 0;
        return s === "---" ? "doc" : "stream";
      }
    }
    this.indentValue = yield* this.pushSpaces(false);
    if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
      this.indentNext = this.indentValue;
    return yield* this.parseBlockStart();
  }
  *parseBlockStart() {
    const [ch0, ch1] = this.peek(2);
    if (!ch1 && !this.atEnd)
      return this.setNext("block-start");
    if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
      const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
      this.indentNext = this.indentValue + 1;
      this.indentValue += n;
      return "block-start";
    }
    return "doc";
  }
  *parseDocument() {
    yield* this.pushSpaces(true);
    const line = this.getLine();
    if (line === null)
      return this.setNext("doc");
    let n = yield* this.pushIndicators();
    switch (line[n]) {
      case "#":
        yield* this.pushCount(line.length - n);
      case undefined:
        yield* this.pushNewline();
        return yield* this.parseLineStart();
      case "{":
      case "[":
        yield* this.pushCount(1);
        this.flowKey = false;
        this.flowLevel = 1;
        return "flow";
      case "}":
      case "]":
        yield* this.pushCount(1);
        return "doc";
      case "*":
        yield* this.pushUntil(isNotAnchorChar);
        return "doc";
      case '"':
      case "'":
        return yield* this.parseQuotedScalar();
      case "|":
      case ">":
        n += yield* this.parseBlockScalarHeader();
        n += yield* this.pushSpaces(true);
        yield* this.pushCount(line.length - n);
        yield* this.pushNewline();
        return yield* this.parseBlockScalar();
      default:
        return yield* this.parsePlainScalar();
    }
  }
  *parseFlowCollection() {
    let nl, sp;
    let indent = -1;
    do {
      nl = yield* this.pushNewline();
      if (nl > 0) {
        sp = yield* this.pushSpaces(false);
        this.indentValue = indent = sp;
      } else {
        sp = 0;
      }
      sp += yield* this.pushSpaces(true);
    } while (nl + sp > 0);
    const line = this.getLine();
    if (line === null)
      return this.setNext("flow");
    if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
      const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
      if (!atFlowEndMarker) {
        this.flowLevel = 0;
        yield FLOW_END;
        return yield* this.parseLineStart();
      }
    }
    let n = 0;
    while (line[n] === ",") {
      n += yield* this.pushCount(1);
      n += yield* this.pushSpaces(true);
      this.flowKey = false;
    }
    n += yield* this.pushIndicators();
    switch (line[n]) {
      case undefined:
        return "flow";
      case "#":
        yield* this.pushCount(line.length - n);
        return "flow";
      case "{":
      case "[":
        yield* this.pushCount(1);
        this.flowKey = false;
        this.flowLevel += 1;
        return "flow";
      case "}":
      case "]":
        yield* this.pushCount(1);
        this.flowKey = true;
        this.flowLevel -= 1;
        return this.flowLevel ? "flow" : "doc";
      case "*":
        yield* this.pushUntil(isNotAnchorChar);
        return "flow";
      case '"':
      case "'":
        this.flowKey = true;
        return yield* this.parseQuotedScalar();
      case ":": {
        const next = this.charAt(1);
        if (this.flowKey || isEmpty(next) || next === ",") {
          this.flowKey = false;
          yield* this.pushCount(1);
          yield* this.pushSpaces(true);
          return "flow";
        }
      }
      default:
        this.flowKey = false;
        return yield* this.parsePlainScalar();
    }
  }
  *parseQuotedScalar() {
    const quote = this.charAt(0);
    let end = this.buffer.indexOf(quote, this.pos + 1);
    if (quote === "'") {
      while (end !== -1 && this.buffer[end + 1] === "'")
        end = this.buffer.indexOf("'", end + 2);
    } else {
      while (end !== -1) {
        let n = 0;
        while (this.buffer[end - 1 - n] === "\\")
          n += 1;
        if (n % 2 === 0)
          break;
        end = this.buffer.indexOf('"', end + 1);
      }
    }
    const qb = this.buffer.substring(0, end);
    let nl = qb.indexOf(`
`, this.pos);
    if (nl !== -1) {
      while (nl !== -1) {
        const cs = this.continueScalar(nl + 1);
        if (cs === -1)
          break;
        nl = qb.indexOf(`
`, cs);
      }
      if (nl !== -1) {
        end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
      }
    }
    if (end === -1) {
      if (!this.atEnd)
        return this.setNext("quoted-scalar");
      end = this.buffer.length;
    }
    yield* this.pushToIndex(end + 1, false);
    return this.flowLevel ? "flow" : "doc";
  }
  *parseBlockScalarHeader() {
    this.blockScalarIndent = -1;
    this.blockScalarKeep = false;
    let i = this.pos;
    while (true) {
      const ch = this.buffer[++i];
      if (ch === "+")
        this.blockScalarKeep = true;
      else if (ch > "0" && ch <= "9")
        this.blockScalarIndent = Number(ch) - 1;
      else if (ch !== "-")
        break;
    }
    return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
  }
  *parseBlockScalar() {
    let nl = this.pos - 1;
    let indent = 0;
    let ch;
    loop:
      for (let i = this.pos;ch = this.buffer[i]; ++i) {
        switch (ch) {
          case " ":
            indent += 1;
            break;
          case `
`:
            nl = i;
            indent = 0;
            break;
          case "\r": {
            const next = this.buffer[i + 1];
            if (!next && !this.atEnd)
              return this.setNext("block-scalar");
            if (next === `
`)
              break;
          }
          default:
            break loop;
        }
      }
    if (!ch && !this.atEnd)
      return this.setNext("block-scalar");
    if (indent >= this.indentNext) {
      if (this.blockScalarIndent === -1)
        this.indentNext = indent;
      else {
        this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
      }
      do {
        const cs = this.continueScalar(nl + 1);
        if (cs === -1)
          break;
        nl = this.buffer.indexOf(`
`, cs);
      } while (nl !== -1);
      if (nl === -1) {
        if (!this.atEnd)
          return this.setNext("block-scalar");
        nl = this.buffer.length;
      }
    }
    let i = nl + 1;
    ch = this.buffer[i];
    while (ch === " ")
      ch = this.buffer[++i];
    if (ch === "\t") {
      while (ch === "\t" || ch === " " || ch === "\r" || ch === `
`)
        ch = this.buffer[++i];
      nl = i - 1;
    } else if (!this.blockScalarKeep) {
      do {
        let i = nl - 1;
        let ch = this.buffer[i];
        if (ch === "\r")
          ch = this.buffer[--i];
        const lastChar = i;
        while (ch === " ")
          ch = this.buffer[--i];
        if (ch === `
` && i >= this.pos && i + 1 + indent > lastChar)
          nl = i;
        else
          break;
      } while (true);
    }
    yield SCALAR2;
    yield* this.pushToIndex(nl + 1, true);
    return yield* this.parseLineStart();
  }
  *parsePlainScalar() {
    const inFlow = this.flowLevel > 0;
    let end = this.pos - 1;
    let i = this.pos - 1;
    let ch;
    while (ch = this.buffer[++i]) {
      if (ch === ":") {
        const next = this.buffer[i + 1];
        if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
          break;
        end = i;
      } else if (isEmpty(ch)) {
        let next = this.buffer[i + 1];
        if (ch === "\r") {
          if (next === `
`) {
            i += 1;
            ch = `
`;
            next = this.buffer[i + 1];
          } else
            end = i;
        }
        if (next === "#" || inFlow && flowIndicatorChars.has(next))
          break;
        if (ch === `
`) {
          const cs = this.continueScalar(i + 1);
          if (cs === -1)
            break;
          i = Math.max(i, cs - 2);
        }
      } else {
        if (inFlow && flowIndicatorChars.has(ch))
          break;
        end = i;
      }
    }
    if (!ch && !this.atEnd)
      return this.setNext("plain-scalar");
    yield SCALAR2;
    yield* this.pushToIndex(end + 1, true);
    return inFlow ? "flow" : "doc";
  }
  *pushCount(n) {
    if (n > 0) {
      yield this.buffer.substr(this.pos, n);
      this.pos += n;
      return n;
    }
    return 0;
  }
  *pushToIndex(i, allowEmpty) {
    const s = this.buffer.slice(this.pos, i);
    if (s) {
      yield s;
      this.pos += s.length;
      return s.length;
    } else if (allowEmpty)
      yield "";
    return 0;
  }
  *pushIndicators() {
    let n = 0;
    loop:
      while (true) {
        switch (this.charAt(0)) {
          case "!":
            n += yield* this.pushTag();
            n += yield* this.pushSpaces(true);
            continue loop;
          case "&":
            n += yield* this.pushUntil(isNotAnchorChar);
            n += yield* this.pushSpaces(true);
            continue loop;
          case "-":
          case "?":
          case ":": {
            const inFlow = this.flowLevel > 0;
            const ch1 = this.charAt(1);
            if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
              if (!inFlow)
                this.indentNext = this.indentValue + 1;
              else if (this.flowKey)
                this.flowKey = false;
              n += yield* this.pushCount(1);
              n += yield* this.pushSpaces(true);
              continue loop;
            }
          }
        }
        break loop;
      }
    return n;
  }
  *pushTag() {
    if (this.charAt(1) === "<") {
      let i = this.pos + 2;
      let ch = this.buffer[i];
      while (!isEmpty(ch) && ch !== ">")
        ch = this.buffer[++i];
      return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
    } else {
      let i = this.pos + 1;
      let ch = this.buffer[i];
      while (ch) {
        if (tagChars.has(ch))
          ch = this.buffer[++i];
        else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
          ch = this.buffer[i += 3];
        } else
          break;
      }
      return yield* this.pushToIndex(i, false);
    }
  }
  *pushNewline() {
    const ch = this.buffer[this.pos];
    if (ch === `
`)
      return yield* this.pushCount(1);
    else if (ch === "\r" && this.charAt(1) === `
`)
      return yield* this.pushCount(2);
    else
      return 0;
  }
  *pushSpaces(allowTabs) {
    let i = this.pos - 1;
    let ch;
    do {
      ch = this.buffer[++i];
    } while (ch === " " || allowTabs && ch === "\t");
    const n = i - this.pos;
    if (n > 0) {
      yield this.buffer.substr(this.pos, n);
      this.pos = i;
    }
    return n;
  }
  *pushUntil(test) {
    let i = this.pos;
    let ch = this.buffer[i];
    while (!test(ch))
      ch = this.buffer[++i];
    return yield* this.pushToIndex(i, false);
  }
}
// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/parse/line-counter.js
class LineCounter {
  constructor() {
    this.lineStarts = [];
    this.addNewLine = (offset) => this.lineStarts.push(offset);
    this.linePos = (offset) => {
      let low = 0;
      let high = this.lineStarts.length;
      while (low < high) {
        const mid = low + high >> 1;
        if (this.lineStarts[mid] < offset)
          low = mid + 1;
        else
          high = mid;
      }
      if (this.lineStarts[low] === offset)
        return { line: low + 1, col: 1 };
      if (low === 0)
        return { line: 0, col: offset };
      const start = this.lineStarts[low - 1];
      return { line: low, col: offset - start + 1 };
    };
  }
}
// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/parse/parser.js
function includesToken(list, type) {
  for (let i = 0;i < list.length; ++i)
    if (list[i].type === type)
      return true;
  return false;
}
function findNonEmptyIndex(list) {
  for (let i = 0;i < list.length; ++i) {
    switch (list[i].type) {
      case "space":
      case "comment":
      case "newline":
        break;
      default:
        return i;
    }
  }
  return -1;
}
function isFlowToken(token) {
  switch (token?.type) {
    case "alias":
    case "scalar":
    case "single-quoted-scalar":
    case "double-quoted-scalar":
    case "flow-collection":
      return true;
    default:
      return false;
  }
}
function getPrevProps(parent) {
  switch (parent.type) {
    case "document":
      return parent.start;
    case "block-map": {
      const it = parent.items[parent.items.length - 1];
      return it.sep ?? it.start;
    }
    case "block-seq":
      return parent.items[parent.items.length - 1].start;
    default:
      return [];
  }
}
function getFirstKeyStartProps(prev) {
  if (prev.length === 0)
    return [];
  let i = prev.length;
  loop:
    while (--i >= 0) {
      switch (prev[i].type) {
        case "doc-start":
        case "explicit-key-ind":
        case "map-value-ind":
        case "seq-item-ind":
        case "newline":
          break loop;
      }
    }
  while (prev[++i]?.type === "space") {}
  return prev.splice(i, prev.length);
}
function arrayPushArray(target, source) {
  if (source.length < 1e5)
    Array.prototype.push.apply(target, source);
  else
    for (let i = 0;i < source.length; ++i)
      target.push(source[i]);
}
function fixFlowSeqItems(fc) {
  if (fc.start.type === "flow-seq-start") {
    for (const it of fc.items) {
      if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
        if (it.key)
          it.value = it.key;
        delete it.key;
        if (isFlowToken(it.value)) {
          if (it.value.end)
            arrayPushArray(it.value.end, it.sep);
          else
            it.value.end = it.sep;
        } else
          arrayPushArray(it.start, it.sep);
        delete it.sep;
      }
    }
  }
}

class Parser {
  constructor(onNewLine) {
    this.atNewLine = true;
    this.atScalar = false;
    this.indent = 0;
    this.offset = 0;
    this.onKeyLine = false;
    this.stack = [];
    this.source = "";
    this.type = "";
    this.lexer = new Lexer;
    this.onNewLine = onNewLine;
  }
  *parse(source, incomplete = false) {
    if (this.onNewLine && this.offset === 0)
      this.onNewLine(0);
    for (const lexeme of this.lexer.lex(source, incomplete))
      yield* this.next(lexeme);
    if (!incomplete)
      yield* this.end();
  }
  *next(source) {
    this.source = source;
    if (this.atScalar) {
      this.atScalar = false;
      yield* this.step();
      this.offset += source.length;
      return;
    }
    const type = tokenType(source);
    if (!type) {
      const message = `Not a YAML token: ${source}`;
      yield* this.pop({ type: "error", offset: this.offset, message, source });
      this.offset += source.length;
    } else if (type === "scalar") {
      this.atNewLine = false;
      this.atScalar = true;
      this.type = "scalar";
    } else {
      this.type = type;
      yield* this.step();
      switch (type) {
        case "newline":
          this.atNewLine = true;
          this.indent = 0;
          if (this.onNewLine)
            this.onNewLine(this.offset + source.length);
          break;
        case "space":
          if (this.atNewLine && source[0] === " ")
            this.indent += source.length;
          break;
        case "explicit-key-ind":
        case "map-value-ind":
        case "seq-item-ind":
          if (this.atNewLine)
            this.indent += source.length;
          break;
        case "doc-mode":
        case "flow-error-end":
          return;
        default:
          this.atNewLine = false;
      }
      this.offset += source.length;
    }
  }
  *end() {
    while (this.stack.length > 0)
      yield* this.pop();
  }
  get sourceToken() {
    const st = {
      type: this.type,
      offset: this.offset,
      indent: this.indent,
      source: this.source
    };
    return st;
  }
  *step() {
    const top = this.peek(1);
    if (this.type === "doc-end" && top?.type !== "doc-end") {
      while (this.stack.length > 0)
        yield* this.pop();
      this.stack.push({
        type: "doc-end",
        offset: this.offset,
        source: this.source
      });
      return;
    }
    if (!top)
      return yield* this.stream();
    switch (top.type) {
      case "document":
        return yield* this.document(top);
      case "alias":
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
        return yield* this.scalar(top);
      case "block-scalar":
        return yield* this.blockScalar(top);
      case "block-map":
        return yield* this.blockMap(top);
      case "block-seq":
        return yield* this.blockSequence(top);
      case "flow-collection":
        return yield* this.flowCollection(top);
      case "doc-end":
        return yield* this.documentEnd(top);
    }
    yield* this.pop();
  }
  peek(n) {
    return this.stack[this.stack.length - n];
  }
  *pop(error) {
    const token = error ?? this.stack.pop();
    if (!token) {
      const message = "Tried to pop an empty stack";
      yield { type: "error", offset: this.offset, source: "", message };
    } else if (this.stack.length === 0) {
      yield token;
    } else {
      const top = this.peek(1);
      if (token.type === "block-scalar") {
        token.indent = "indent" in top ? top.indent : 0;
      } else if (token.type === "flow-collection" && top.type === "document") {
        token.indent = 0;
      }
      if (token.type === "flow-collection")
        fixFlowSeqItems(token);
      switch (top.type) {
        case "document":
          top.value = token;
          break;
        case "block-scalar":
          top.props.push(token);
          break;
        case "block-map": {
          const it = top.items[top.items.length - 1];
          if (it.value) {
            top.items.push({ start: [], key: token, sep: [] });
            this.onKeyLine = true;
            return;
          } else if (it.sep) {
            it.value = token;
          } else {
            Object.assign(it, { key: token, sep: [] });
            this.onKeyLine = !it.explicitKey;
            return;
          }
          break;
        }
        case "block-seq": {
          const it = top.items[top.items.length - 1];
          if (it.value)
            top.items.push({ start: [], value: token });
          else
            it.value = token;
          break;
        }
        case "flow-collection": {
          const it = top.items[top.items.length - 1];
          if (!it || it.value)
            top.items.push({ start: [], key: token, sep: [] });
          else if (it.sep)
            it.value = token;
          else
            Object.assign(it, { key: token, sep: [] });
          return;
        }
        default:
          yield* this.pop();
          yield* this.pop(token);
      }
      if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
        const last = token.items[token.items.length - 1];
        if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
          if (top.type === "document")
            top.end = last.start;
          else
            top.items.push({ start: last.start });
          token.items.splice(-1, 1);
        }
      }
    }
  }
  *stream() {
    switch (this.type) {
      case "directive-line":
        yield { type: "directive", offset: this.offset, source: this.source };
        return;
      case "byte-order-mark":
      case "space":
      case "comment":
      case "newline":
        yield this.sourceToken;
        return;
      case "doc-mode":
      case "doc-start": {
        const doc = {
          type: "document",
          offset: this.offset,
          start: []
        };
        if (this.type === "doc-start")
          doc.start.push(this.sourceToken);
        this.stack.push(doc);
        return;
      }
    }
    yield {
      type: "error",
      offset: this.offset,
      message: `Unexpected ${this.type} token in YAML stream`,
      source: this.source
    };
  }
  *document(doc) {
    if (doc.value)
      return yield* this.lineEnd(doc);
    switch (this.type) {
      case "doc-start": {
        if (findNonEmptyIndex(doc.start) !== -1) {
          yield* this.pop();
          yield* this.step();
        } else
          doc.start.push(this.sourceToken);
        return;
      }
      case "anchor":
      case "tag":
      case "space":
      case "comment":
      case "newline":
        doc.start.push(this.sourceToken);
        return;
    }
    const bv = this.startBlockValue(doc);
    if (bv)
      this.stack.push(bv);
    else {
      yield {
        type: "error",
        offset: this.offset,
        message: `Unexpected ${this.type} token in YAML document`,
        source: this.source
      };
    }
  }
  *scalar(scalar) {
    if (this.type === "map-value-ind") {
      const prev = getPrevProps(this.peek(2));
      const start = getFirstKeyStartProps(prev);
      let sep;
      if (scalar.end) {
        sep = scalar.end;
        sep.push(this.sourceToken);
        delete scalar.end;
      } else
        sep = [this.sourceToken];
      const map = {
        type: "block-map",
        offset: scalar.offset,
        indent: scalar.indent,
        items: [{ start, key: scalar, sep }]
      };
      this.onKeyLine = true;
      this.stack[this.stack.length - 1] = map;
    } else
      yield* this.lineEnd(scalar);
  }
  *blockScalar(scalar) {
    switch (this.type) {
      case "space":
      case "comment":
      case "newline":
        scalar.props.push(this.sourceToken);
        return;
      case "scalar":
        scalar.source = this.source;
        this.atNewLine = true;
        this.indent = 0;
        if (this.onNewLine) {
          let nl = this.source.indexOf(`
`) + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf(`
`, nl) + 1;
          }
        }
        yield* this.pop();
        break;
      default:
        yield* this.pop();
        yield* this.step();
    }
  }
  *blockMap(map) {
    const it = map.items[map.items.length - 1];
    switch (this.type) {
      case "newline":
        this.onKeyLine = false;
        if (it.value) {
          const end = "end" in it.value ? it.value.end : undefined;
          const last = Array.isArray(end) ? end[end.length - 1] : undefined;
          if (last?.type === "comment")
            end?.push(this.sourceToken);
          else
            map.items.push({ start: [this.sourceToken] });
        } else if (it.sep) {
          it.sep.push(this.sourceToken);
        } else {
          it.start.push(this.sourceToken);
        }
        return;
      case "space":
      case "comment":
        if (it.value) {
          map.items.push({ start: [this.sourceToken] });
        } else if (it.sep) {
          it.sep.push(this.sourceToken);
        } else {
          if (this.atIndentedComment(it.start, map.indent)) {
            const prev = map.items[map.items.length - 2];
            const end = prev?.value?.end;
            if (Array.isArray(end)) {
              arrayPushArray(end, it.start);
              end.push(this.sourceToken);
              map.items.pop();
              return;
            }
          }
          it.start.push(this.sourceToken);
        }
        return;
    }
    if (this.indent >= map.indent) {
      const atMapIndent = !this.onKeyLine && this.indent === map.indent;
      const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
      let start = [];
      if (atNextItem && it.sep && !it.value) {
        const nl = [];
        for (let i = 0;i < it.sep.length; ++i) {
          const st = it.sep[i];
          switch (st.type) {
            case "newline":
              nl.push(i);
              break;
            case "space":
              break;
            case "comment":
              if (st.indent > map.indent)
                nl.length = 0;
              break;
            default:
              nl.length = 0;
          }
        }
        if (nl.length >= 2)
          start = it.sep.splice(nl[1]);
      }
      switch (this.type) {
        case "anchor":
        case "tag":
          if (atNextItem || it.value) {
            start.push(this.sourceToken);
            map.items.push({ start });
            this.onKeyLine = true;
          } else if (it.sep) {
            it.sep.push(this.sourceToken);
          } else {
            it.start.push(this.sourceToken);
          }
          return;
        case "explicit-key-ind":
          if (!it.sep && !it.explicitKey) {
            it.start.push(this.sourceToken);
            it.explicitKey = true;
          } else if (atNextItem || it.value) {
            start.push(this.sourceToken);
            map.items.push({ start, explicitKey: true });
          } else {
            this.stack.push({
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken], explicitKey: true }]
            });
          }
          this.onKeyLine = true;
          return;
        case "map-value-ind":
          if (it.explicitKey) {
            if (!it.sep) {
              if (includesToken(it.start, "newline")) {
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              } else {
                const start = getFirstKeyStartProps(it.start);
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start, key: null, sep: [this.sourceToken] }]
                });
              }
            } else if (it.value) {
              map.items.push({ start: [], key: null, sep: [this.sourceToken] });
            } else if (includesToken(it.sep, "map-value-ind")) {
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start, key: null, sep: [this.sourceToken] }]
              });
            } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
              const start = getFirstKeyStartProps(it.start);
              const key = it.key;
              const sep = it.sep;
              sep.push(this.sourceToken);
              delete it.key;
              delete it.sep;
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start, key, sep }]
              });
            } else if (start.length > 0) {
              it.sep = it.sep.concat(start, this.sourceToken);
            } else {
              it.sep.push(this.sourceToken);
            }
          } else {
            if (!it.sep) {
              Object.assign(it, { key: null, sep: [this.sourceToken] });
            } else if (it.value || atNextItem) {
              map.items.push({ start, key: null, sep: [this.sourceToken] });
            } else if (includesToken(it.sep, "map-value-ind")) {
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start: [], key: null, sep: [this.sourceToken] }]
              });
            } else {
              it.sep.push(this.sourceToken);
            }
          }
          this.onKeyLine = true;
          return;
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar": {
          const fs = this.flowScalar(this.type);
          if (atNextItem || it.value) {
            map.items.push({ start, key: fs, sep: [] });
            this.onKeyLine = true;
          } else if (it.sep) {
            this.stack.push(fs);
          } else {
            Object.assign(it, { key: fs, sep: [] });
            this.onKeyLine = true;
          }
          return;
        }
        default: {
          const bv = this.startBlockValue(map);
          if (bv) {
            if (bv.type === "block-seq") {
              if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                yield* this.pop({
                  type: "error",
                  offset: this.offset,
                  message: "Unexpected block-seq-ind on same line with key",
                  source: this.source
                });
                return;
              }
            } else if (atMapIndent) {
              map.items.push({ start });
            }
            this.stack.push(bv);
            return;
          }
        }
      }
    }
    yield* this.pop();
    yield* this.step();
  }
  *blockSequence(seq) {
    const it = seq.items[seq.items.length - 1];
    switch (this.type) {
      case "newline":
        if (it.value) {
          const end = "end" in it.value ? it.value.end : undefined;
          const last = Array.isArray(end) ? end[end.length - 1] : undefined;
          if (last?.type === "comment")
            end?.push(this.sourceToken);
          else
            seq.items.push({ start: [this.sourceToken] });
        } else
          it.start.push(this.sourceToken);
        return;
      case "space":
      case "comment":
        if (it.value)
          seq.items.push({ start: [this.sourceToken] });
        else {
          if (this.atIndentedComment(it.start, seq.indent)) {
            const prev = seq.items[seq.items.length - 2];
            const end = prev?.value?.end;
            if (Array.isArray(end)) {
              arrayPushArray(end, it.start);
              end.push(this.sourceToken);
              seq.items.pop();
              return;
            }
          }
          it.start.push(this.sourceToken);
        }
        return;
      case "anchor":
      case "tag":
        if (it.value || this.indent <= seq.indent)
          break;
        it.start.push(this.sourceToken);
        return;
      case "seq-item-ind":
        if (this.indent !== seq.indent)
          break;
        if (it.value || includesToken(it.start, "seq-item-ind"))
          seq.items.push({ start: [this.sourceToken] });
        else
          it.start.push(this.sourceToken);
        return;
    }
    if (this.indent > seq.indent) {
      const bv = this.startBlockValue(seq);
      if (bv) {
        this.stack.push(bv);
        return;
      }
    }
    yield* this.pop();
    yield* this.step();
  }
  *flowCollection(fc) {
    const it = fc.items[fc.items.length - 1];
    if (this.type === "flow-error-end") {
      let top;
      do {
        yield* this.pop();
        top = this.peek(1);
      } while (top?.type === "flow-collection");
    } else if (fc.end.length === 0) {
      switch (this.type) {
        case "comma":
        case "explicit-key-ind":
          if (!it || it.sep)
            fc.items.push({ start: [this.sourceToken] });
          else
            it.start.push(this.sourceToken);
          return;
        case "map-value-ind":
          if (!it || it.value)
            fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
          else if (it.sep)
            it.sep.push(this.sourceToken);
          else
            Object.assign(it, { key: null, sep: [this.sourceToken] });
          return;
        case "space":
        case "comment":
        case "newline":
        case "anchor":
        case "tag":
          if (!it || it.value)
            fc.items.push({ start: [this.sourceToken] });
          else if (it.sep)
            it.sep.push(this.sourceToken);
          else
            it.start.push(this.sourceToken);
          return;
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar": {
          const fs = this.flowScalar(this.type);
          if (!it || it.value)
            fc.items.push({ start: [], key: fs, sep: [] });
          else if (it.sep)
            this.stack.push(fs);
          else
            Object.assign(it, { key: fs, sep: [] });
          return;
        }
        case "flow-map-end":
        case "flow-seq-end":
          fc.end.push(this.sourceToken);
          return;
      }
      const bv = this.startBlockValue(fc);
      if (bv)
        this.stack.push(bv);
      else {
        yield* this.pop();
        yield* this.step();
      }
    } else {
      const parent = this.peek(2);
      if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
        yield* this.pop();
        yield* this.step();
      } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        fixFlowSeqItems(fc);
        const sep = fc.end.splice(1, fc.end.length);
        sep.push(this.sourceToken);
        const map = {
          type: "block-map",
          offset: fc.offset,
          indent: fc.indent,
          items: [{ start, key: fc, sep }]
        };
        this.onKeyLine = true;
        this.stack[this.stack.length - 1] = map;
      } else {
        yield* this.lineEnd(fc);
      }
    }
  }
  flowScalar(type) {
    if (this.onNewLine) {
      let nl = this.source.indexOf(`
`) + 1;
      while (nl !== 0) {
        this.onNewLine(this.offset + nl);
        nl = this.source.indexOf(`
`, nl) + 1;
      }
    }
    return {
      type,
      offset: this.offset,
      indent: this.indent,
      source: this.source
    };
  }
  startBlockValue(parent) {
    switch (this.type) {
      case "alias":
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
        return this.flowScalar(this.type);
      case "block-scalar-header":
        return {
          type: "block-scalar",
          offset: this.offset,
          indent: this.indent,
          props: [this.sourceToken],
          source: ""
        };
      case "flow-map-start":
      case "flow-seq-start":
        return {
          type: "flow-collection",
          offset: this.offset,
          indent: this.indent,
          start: this.sourceToken,
          items: [],
          end: []
        };
      case "seq-item-ind":
        return {
          type: "block-seq",
          offset: this.offset,
          indent: this.indent,
          items: [{ start: [this.sourceToken] }]
        };
      case "explicit-key-ind": {
        this.onKeyLine = true;
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        start.push(this.sourceToken);
        return {
          type: "block-map",
          offset: this.offset,
          indent: this.indent,
          items: [{ start, explicitKey: true }]
        };
      }
      case "map-value-ind": {
        this.onKeyLine = true;
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        return {
          type: "block-map",
          offset: this.offset,
          indent: this.indent,
          items: [{ start, key: null, sep: [this.sourceToken] }]
        };
      }
    }
    return null;
  }
  atIndentedComment(start, indent) {
    if (this.type !== "comment")
      return false;
    if (this.indent <= indent)
      return false;
    return start.every((st) => st.type === "newline" || st.type === "space");
  }
  *documentEnd(docEnd) {
    if (this.type !== "doc-mode") {
      if (docEnd.end)
        docEnd.end.push(this.sourceToken);
      else
        docEnd.end = [this.sourceToken];
      if (this.type === "newline")
        yield* this.pop();
    }
  }
  *lineEnd(token) {
    switch (this.type) {
      case "comma":
      case "doc-start":
      case "doc-end":
      case "flow-seq-end":
      case "flow-map-end":
      case "map-value-ind":
        yield* this.pop();
        yield* this.step();
        break;
      case "newline":
        this.onKeyLine = false;
      case "space":
      case "comment":
      default:
        if (token.end)
          token.end.push(this.sourceToken);
        else
          token.end = [this.sourceToken];
        if (this.type === "newline")
          yield* this.pop();
    }
  }
}
// ../node_modules/.bun/yaml@2.9.1/node_modules/yaml/browser/dist/public-api.js
function parseOptions(options) {
  const prettyErrors = options.prettyErrors !== false;
  const lineCounter = options.lineCounter || prettyErrors && new LineCounter || null;
  return { lineCounter, prettyErrors };
}
function parseDocument(source, options = {}) {
  const { lineCounter, prettyErrors } = parseOptions(options);
  const parser = new Parser(lineCounter?.addNewLine);
  const composer = new Composer(options);
  let doc = null;
  for (const _doc of composer.compose(parser.parse(source), true, source.length)) {
    if (!doc)
      doc = _doc;
    else if (doc.options.logLevel !== "silent") {
      doc.errors.push(new YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
      break;
    }
  }
  if (prettyErrors && lineCounter) {
    doc.errors.forEach(prettifyError(source, lineCounter));
    doc.warnings.forEach(prettifyError(source, lineCounter));
  }
  return doc;
}
// ../packages/metadata/src/markdown-link.ts
var SPACE = /\s/;
var LINE_BREAK = /[\n\r\u2028\u2029]/;
function markdownLinkAddress(s) {
  const L = s.length;
  const open = s[0] === "!" ? 1 : 0;
  if (s[open] !== "[" || s[L - 1] !== ")")
    return;
  let z = L - 1;
  while (z > 0 && SPACE.test(s[z - 1]))
    z--;
  const end = (v) => v >= z && v <= L - 1;
  const spaces = new Int32Array(L + 1);
  const notSpace = new Int32Array(L + 1);
  const plain = new Int32Array(L + 1);
  const nextGt = new Int32Array(L + 1).fill(-1);
  const nextDq = new Int32Array(L + 1).fill(-1);
  const nextSq = new Int32Array(L + 1).fill(-1);
  for (let i = L - 1;i >= 0; i--) {
    const c = s[i];
    spaces[i] = SPACE.test(c) ? spaces[i + 1] + 1 : 0;
    notSpace[i] = c !== " " ? notSpace[i + 1] + 1 : 0;
    plain[i] = c !== " " && c !== '"' ? plain[i + 1] + 1 : 0;
    nextGt[i] = c === ">" ? i : nextGt[i + 1];
    nextDq[i] = c === '"' ? i : nextDq[i + 1];
    nextSq[i] = c === "'" ? i : nextSq[i + 1];
  }
  const title = (t) => {
    const c = s[t];
    if (notSpace[t] >= 1 && Math.max(t + 1, z) <= Math.min(t + notSpace[t], L - 1))
      return true;
    if (c === '"' || c === "'") {
      const close = (c === '"' ? nextDq : nextSq)[t + 1];
      if (close >= t + 2 && end(close + 1))
        return true;
    }
    const noQuoteUntil = nextSq[t + 1] === -1 || nextSq[t + 1] > z - 2;
    return c === "(" && z - 1 >= t + 2 && s[z - 1] === ")" && noQuoteUntil;
  };
  const nextTitle = new Float64Array(L + 2).fill(Infinity);
  for (let t = L - 1;t >= 0; t--)
    nextTitle[t] = title(t) ? t : nextTitle[t + 1];
  const rest = (u) => end(u) || spaces[u] >= 1 && nextTitle[u + 1] <= u + spaces[u];
  const nextRest = new Float64Array(L + 2).fill(Infinity);
  for (let u = L;u >= 0; u--)
    nextRest[u] = rest(u) ? u : nextRest[u + 1];
  for (let p = open + 1;p < L - 1; p++) {
    if (LINE_BREAK.test(s[p]))
      break;
    if (s[p] !== "]" || s[p + 1] !== "(")
      continue;
    const q = p + 2;
    for (let c = spaces[q];c >= 0; c--) {
      const r = q + c;
      if (s[r] === "<") {
        const g = nextGt[r + 1] ?? -1;
        if (g !== -1 && rest(g + 1))
          return s.slice(r, g + 1);
      }
      if (plain[r] >= 1) {
        const u = nextRest[r + 1];
        if (u <= r + plain[r])
          return s.slice(r, u);
      }
      if (end(r))
        return null;
    }
  }
  return;
}

// ../packages/metadata/src/frontmatter.ts
var YAML_OPTIONS = { logLevel: "error", prettyErrors: false, resolveKnownTags: false, uniqueKeys: false };
var ANCHORS_MAX = 200;
var DEPTH_MAX = 256;
var TOO_LARGE = { ok: false, error: "too-large" };
var invalid = (message) => ({ ok: false, error: "invalid", message: message.split(`
`)[0] });
function readYaml(text) {
  const doc = parseDocument(text, YAML_OPTIONS);
  const error = doc.errors[0];
  if (error)
    return invalid(error.message);
  const shape = shapeOf(doc.contents);
  if (shape === "duplicate-key")
    return invalid("Map keys must be unique");
  if (shape === "too-large")
    return TOO_LARGE;
  try {
    return { ok: true, value: doc.toJS() };
  } catch (e) {
    if (e instanceof ReferenceError || e instanceof YAMLError)
      return invalid(e.message);
    throw e;
  }
}
function readProperties(text) {
  if (text.length > FM_SIZE_MAX)
    return TOO_LARGE;
  let read = text.length < REMEMBER_MIN ? undefined : remembered.get(text);
  if (read !== undefined) {
    remembered.delete(text);
    remembered.set(text, read);
  } else {
    read = propertiesJson(text);
    if (text.length >= REMEMBER_MIN)
      remember(text, read);
  }
  return read.ok ? { ok: true, properties: JSON.parse(read.json) } : read;
}
function propertiesJson(text) {
  const read = readYaml(text);
  if (!read.ok)
    return read;
  const value = read.value;
  if (value === null)
    return { ok: true, json: "{}" };
  if (typeof value !== "object" || Array.isArray(value))
    return invalid("YAML that is not a mapping of properties");
  const json = jsonWithin(value, FM_SIZE_MAX);
  return json === null ? TOO_LARGE : { ok: true, json };
}
var REMEMBER_MIN = 1024;
var REMEMBERED_MAX = 1 << 20;
var remembered = new Map;
var rememberedChars = 0;
function remember(text, read) {
  const cost = (t, r) => t.length + (r.ok ? r.json.length : 0);
  remembered.set(text, read);
  rememberedChars += cost(text, read);
  for (const [t, r] of remembered) {
    if (rememberedChars <= REMEMBERED_MAX || t === text)
      break;
    remembered.delete(t);
    rememberedChars -= cost(t, r);
  }
}
function shapeOf(root) {
  const stack = [[root, 0]];
  let anchors = 0;
  while (stack.length) {
    const [node, depth] = stack.pop();
    if (depth > DEPTH_MAX)
      return "too-large";
    const anchored = isAlias(node) || (isScalar(node) || isCollection(node)) && !!node.anchor;
    if (anchored && ++anchors > ANCHORS_MAX)
      return "too-large";
    if (isMap(node)) {
      const keys = new Set;
      for (const pair of node.items) {
        const key = pair.key;
        if (isScalar(key) && !Number.isNaN(key.value)) {
          if (keys.has(key.value))
            return "duplicate-key";
          keys.add(key.value);
        }
        stack.push([pair.key, depth + 1], [pair.value, depth + 1]);
      }
    } else if (isSeq(node))
      for (const item of node.items)
        stack.push([item, depth + 1]);
    else if (isPair(node))
      stack.push([node.key, depth + 1], [node.value, depth + 1]);
  }
  return "ok";
}

class TooLong extends Error {
}
function jsonWithin(value, max) {
  let estimate = 0;
  try {
    const json = JSON.stringify(value, (key, item) => {
      estimate += key.length + (typeof item === "string" ? item.length : 0) + 4;
      if (estimate > max)
        throw new TooLong;
      return item;
    });
    return json.length > max ? null : json;
  } catch (e) {
    if (e instanceof TooLong || e instanceof TypeError)
      return null;
    throw e;
  }
}
var TAGS_KEY = /^tags$/i;
function frontmatterTags(properties) {
  const key = Object.keys(properties).find((k) => TAGS_KEY.test(k));
  const value = key === undefined ? undefined : properties[key];
  if (!value)
    return [];
  const texts = typeof value === "string" ? [value] : Array.isArray(value) ? value.filter((x) => typeof x === "string") : [];
  return texts.map((t) => t.trim()).filter((t) => t !== "" && !t.includes(" ")).map((t) => t.startsWith("#") ? t.slice(1) : t);
}
var linkText = (s) => s.replace(/\u00A0/g, " ").trim().normalize("NFC");
function frontmatterLink(text) {
  let target;
  if (text.startsWith("[[") && text.endsWith("]]")) {
    const inner = text.slice(2, -2);
    const bar = inner.indexOf("|");
    target = (bar > 0 ? inner.slice(0, bar) : inner).trim();
    if (target.endsWith("\\"))
      target = target.slice(0, -1);
  } else if (text.startsWith("[") && text.endsWith(")")) {
    let address = markdownLinkAddress(text);
    if (address === undefined || address === null)
      return null;
    if (address.startsWith("<") && address.endsWith(">"))
      address = address.slice(1, -1).trim();
    if (!address.startsWith("./") && !address.startsWith("../") && address.includes(":"))
      return null;
    target = decodeUriOr(address);
  } else
    return null;
  const path = linkText(target);
  const hash = path.indexOf("#");
  return (hash < 0 ? path : path.slice(0, hash)) || null;
}
function decodeUriOr(s) {
  try {
    return decodeURI(s);
  } catch (e) {
    if (e instanceof URIError)
      return s;
    throw e;
  }
}
function breaksObsidianReader(properties) {
  const stack = [properties];
  while (stack.length) {
    const value = stack.pop();
    if (typeof value === "string") {
      if (value.startsWith("[") && value.endsWith(")") && markdownLinkAddress(value) === null)
        return true;
    } else if (value && typeof value === "object") {
      for (const item of Array.isArray(value) ? value : Object.values(value))
        stack.push(item);
    }
  }
  return false;
}
function fmFacts(properties, tag, link) {
  for (const t of frontmatterTags(properties))
    tag(t);
  const stack = [properties];
  while (stack.length) {
    const value = stack.pop();
    if (typeof value === "string") {
      const target = frontmatterLink(value);
      if (target)
        link(target);
    } else if (value && typeof value === "object") {
      const items = Array.isArray(value) ? value : Object.values(value);
      for (let i = items.length - 1;i >= 0; i--)
        stack.push(items[i]);
    }
  }
}

// ../packages/metadata/src/inline.ts
function step(s, c, o) {
  switch (s.m) {
    case "text":
      return text(s, c, o);
    case "tag":
      return tag(s, c, o);
    case "wiki":
      return wiki(s, c, o);
    case "dest":
      return dest(s, c, o);
    case "code":
      return code(s, c, o);
    case "math":
      return math(s, c, o);
    case "mathBlock":
      if (s.dollar) {
        s.dollar = false;
        if (c === "$") {
          s.m = "text";
          s.ws = false;
          return;
        }
      }
      if (c === "$")
        s.dollar = true;
      return;
    case "comment":
      if (s.pct) {
        s.pct = false;
        if (c === "%") {
          s.m = "text";
          s.ws = false;
          return;
        }
      }
      if (c === "%")
        s.pct = true;
      return;
    case "html":
      if (c === "-") {
        s.lt = Math.min(s.lt + 1, 2);
        return;
      }
      if (c === ">" && s.lt >= 2) {
        s.lt = 0;
        s.m = "text";
        s.ws = false;
        return;
      }
      s.lt = 0;
      return;
  }
}
function text(s, c, o) {
  if (s.esc) {
    s.esc = false;
    if (c !== `
`) {
      s.ws = false;
      return;
    }
  }
  if (s.ticks > 0) {
    if (c === "`") {
      s.ticks++;
      return;
    }
    const n = s.ticks;
    s.ticks = 0;
    openCode(s, n, c, o);
    return;
  }
  if (s.pct) {
    s.pct = false;
    if (c === "%") {
      s.m = "comment";
      return;
    }
    s.ws = false;
  }
  if (s.dollar) {
    s.dollar = false;
    if (c === "$") {
      s.m = "mathBlock";
      return;
    }
    if (!isWs(c)) {
      openMath(s, c, o);
      return;
    }
    s.ws = false;
  }
  if (s.lt > 0) {
    const was = s.lt;
    s.lt = 0;
    if (c === "!--"[was - 1]) {
      if (was === 3)
        s.m = "html";
      else
        s.lt = was + 1;
      return;
    }
    s.ws = false;
    if (was === 2)
      s.bang = true;
  }
  if (s.bang) {
    s.bang = false;
    if (c === "[") {
      s.br = 2;
      return;
    }
    s.ws = false;
  }
  if (s.br > 0) {
    const kind = s.br;
    s.br = 0;
    if (c === "[") {
      resetLink(s);
      s.m = "wiki";
      s.embed = kind === 2;
      return;
    }
    s.md = kind;
    s.ws = false;
  }
  if (s.rb) {
    s.rb = false;
    if (c === "(" && s.md > 0) {
      resetLink(s);
      s.m = "dest";
      s.embed = s.md === 2;
      s.md = 0;
      return;
    }
    s.md = 0;
    s.ws = false;
  }
  switch (c) {
    case `
`:
      s.md = 0;
      s.ws = true;
      return;
    case "\\":
      s.esc = true;
      s.ws = false;
      return;
    case "`":
      s.ticks = 1;
      return;
    case "%":
      s.pct = true;
      return;
    case "$":
      if (s.noMath)
        break;
      s.dollar = true;
      return;
    case "<":
      s.lt = 1;
      return;
    case "!":
      s.bang = true;
      return;
    case "[":
      s.br = 1;
      return;
    case "]":
      s.rb = true;
      return;
    case "#":
      if (s.ws) {
        s.m = "tag";
        s.buf = "";
        return;
      }
      break;
  }
  s.ws = isWs(c);
}
function openCode(s, n, c, o) {
  const alt = s.noAlt ? null : { ...s, ws: false, noAlt: true, noMath: true };
  s.m = "code";
  s.codeLen = n;
  s.ticks = 0;
  if (alt)
    o.fork(alt, c);
  code(s, c, o);
}
function code(s, c, o) {
  if (c === "`") {
    s.ticks++;
    return;
  }
  if (s.ticks > 0) {
    const n = s.ticks;
    s.ticks = 0;
    if (n === s.codeLen) {
      s.m = "text";
      s.codeLen = 0;
      s.ws = false;
      o.close();
      text(s, c, o);
    }
  }
}
function openMath(s, c, o) {
  const alt = { ...s, ws: false, noAlt: true, noMath: true };
  s.m = "math";
  s.mws = false;
  o.fork(alt, c);
  math(s, c, o);
}
function math(s, c, o) {
  if (s.dollar) {
    s.dollar = false;
    if (!(c >= "0" && c <= "9")) {
      s.m = "text";
      s.ws = false;
      o.close();
      text(s, c, o);
      return;
    }
  }
  if (c === `
`) {
    o.adopt();
    return;
  }
  if (c === "$" && !s.mws) {
    s.dollar = true;
    return;
  }
  s.mws = isWs(c);
}
function tag(s, c, o) {
  if (isTagChar(c)) {
    if (s.buf.length >= LIMIT) {
      o.overflow();
      s.buf = "";
      s.m = "text";
      s.ws = false;
      return;
    }
    s.buf += c;
    return;
  }
  if (validTag(s.buf))
    o.tag(s.buf);
  s.buf = "";
  s.m = "text";
  s.ws = false;
  text(s, c, o);
}
function resetLink(s) {
  s.buf = "";
  s.ext = false;
  s.part = 0;
  s.embed = false;
  s.depth = 0;
  s.rb = false;
}
function addBuf(s, c, o) {
  if (c === ":" && externalScheme(s.buf)) {
    s.ext = true;
    s.buf = "";
    return;
  }
  if (s.buf.length >= LIMIT) {
    o.overflow();
    s.ext = true;
    s.buf = "";
    return;
  }
  s.buf += c;
}
function emit(s, t, o) {
  if (t === null)
    return;
  if (s.embed)
    o.embed(t);
  else
    o.link(t);
}
function wikiChar(s, c, o) {
  if (s.part > 0 || s.ext)
    return;
  if (c === "|" || c === "#") {
    s.part = 1;
    return;
  }
  addBuf(s, c, o);
}
function wiki(s, c, o) {
  if (s.rb) {
    s.rb = false;
    if (c === "]") {
      if (!s.ext)
        emit(s, resolveTarget(s.buf.trim(), false), o);
      resetLink(s);
      s.m = "text";
      s.ws = false;
      return;
    }
    wikiChar(s, "]", o);
  }
  if (c === `
`) {
    resetLink(s);
    s.m = "text";
    text(s, c, o);
    return;
  }
  if (c === "]") {
    s.rb = true;
    return;
  }
  wikiChar(s, c, o);
}
function dest(s, c, o) {
  if (c === `
`) {
    resetLink(s);
    s.m = "text";
    text(s, c, o);
    return;
  }
  if (c === "(")
    s.depth++;
  else if (c === ")") {
    if (s.depth === 0) {
      if (!s.ext) {
        let t = s.buf.trim().replace(/\s+("[^"]*"|'[^']*')$/, "");
        if (t.startsWith("<") && t.endsWith(">"))
          t = t.slice(1, -1);
        emit(s, resolveTarget(t, true), o);
      }
      resetLink(s);
      s.m = "text";
      s.ws = false;
      return;
    }
    s.depth--;
  }
  if (s.ext)
    return;
  if (s.buf === "" && isWs(c))
    return;
  addBuf(s, c, o);
}

// ../packages/metadata/src/markdown.ts
var CODE_INFOS = new Set(["dataviewjs", "js-engine", "templater"]);

class Acc {
  tags = new Map;
  links = new Set;
  embeds = new Set;
  hasCode = false;
  properties = {};
  badFrontmatter = null;
  tag(t) {
    const k = t.toLowerCase();
    if (!this.tags.has(k))
      this.tags.set(k, t);
  }
  facts() {
    return {
      properties: this.properties,
      tags: [...this.tags.values()],
      links: [...this.links],
      embeds: [...this.embeds],
      hasCode: this.hasCode
    };
  }
}
function result(st, acc) {
  if (st.failed === "frontmatter")
    return { ok: false, error: { error: "frontmatter", message: "the frontmatter is too large to read" } };
  if (st.failed === "unknown")
    return { ok: false, error: { error: "unknown", message: "a link or tag is too long to read" } };
  if (st.noMetadata) {
    const facts = { properties: {}, tags: [], links: [], embeds: [], hasCode: acc.hasCode };
    return { ok: false, error: { error: "frontmatter", message: "a property is a markdown link with no address: Obsidian keeps no metadata", facts } };
  }
  if (acc.badFrontmatter !== null) {
    return { ok: false, error: { error: "frontmatter", message: `the frontmatter gives no properties: ${acc.badFrontmatter}`, facts: acc.facts() } };
  }
  return { ok: true, value: acc.facts() };
}

class MdRun {
  st;
  acc;
  out;
  altOut;
  constructor(st, acc) {
    this.st = st;
    this.acc = acc;
    this.out = {
      tag: (t) => acc.tag(t),
      link: (t) => acc.links.add(t),
      embed: (t) => acc.embeds.add(t),
      overflow: () => {
        st.failed = "unknown";
      },
      fork: (s, c) => {
        const alt = { s, tags: [], links: [], embeds: [], unknown: false };
        st.alt = alt;
        step(s, c, this.altOut);
      },
      close: () => {
        st.alt = null;
      },
      adopt: () => this.adopt()
    };
    const add = (list) => (t) => {
      const a = st.alt;
      if (a && !list(a).includes(t))
        list(a).push(t);
    };
    this.altOut = {
      tag: add((a) => a.tags),
      link: add((a) => a.links),
      embed: add((a) => a.embeds),
      overflow: () => {
        if (st.alt)
          st.alt.unknown = true;
      },
      fork: () => {},
      close: () => {},
      adopt: () => {}
    };
  }
  push(text) {
    const st = this.st;
    let i = 0;
    if (st.hi && text.length > 0) {
      const h = st.hi;
      st.hi = "";
      const n = text.charCodeAt(0);
      if (n >= 56320 && n <= 57343) {
        this.char(h + text[0]);
        i = 1;
      } else
        this.char(h);
    }
    for (;i < text.length; i++) {
      if (st.failed)
        return;
      const code = text.charCodeAt(i);
      if (code >= 55296 && code <= 56319) {
        if (i + 1 >= text.length) {
          st.hi = text[i];
          return;
        }
        const n = text.charCodeAt(i + 1);
        if (n >= 56320 && n <= 57343) {
          this.char(text.slice(i, i + 2));
          i++;
          continue;
        }
      }
      this.char(text[i]);
    }
  }
  finish(final) {
    const st = this.st;
    if (!final)
      return;
    if (st.hi) {
      const h = st.hi;
      st.hi = "";
      this.char(h);
    }
    if (st.failed || st.start)
      return;
    if (st.probe) {
      const p = st.probe;
      st.probe = null;
      this.replay("-", p.n);
      if (st.failed)
        return;
    }
    if (st.fm) {
      const text = st.fm.text + st.fm.line;
      st.fm = null;
      this.replay("-", 3);
      this.body(`
`);
      for (const c of text)
        this.body(c);
      if (st.failed)
        return;
    }
    this.body(`
`);
    if (!st.fence)
      this.paragraphBreak();
  }
  char(c) {
    const st = this.st;
    if (st.failed)
      return;
    if (c === `
` && st.cr) {
      st.cr = false;
      return;
    }
    if (c === "\r") {
      st.cr = true;
      c = `
`;
    } else
      st.cr = false;
    if (st.start) {
      st.start = false;
      if (c === "\uFEFF" || c === "-") {
        st.probe = { n: c === "-" ? 1 : 0 };
        return;
      }
    }
    if (st.probe)
      return this.probeChar(c);
    if (st.fm)
      return this.fmChar(c);
    this.body(c);
  }
  replay(c, n) {
    for (let i = 0;i < n; i++)
      this.body(c);
  }
  probeChar(c) {
    const st = this.st;
    const p = st.probe;
    if (c === "-" && p.n < 3) {
      p.n++;
      return;
    }
    st.probe = null;
    if (p.n === 3 && c === `
`) {
      st.fm = { text: "", line: "" };
      return;
    }
    this.replay("-", p.n);
    this.body(c);
  }
  fmChar(c) {
    const st = this.st;
    const fm = st.fm;
    if (fm.text.length + fm.line.length + c.length > FM_SIZE_MAX) {
      st.failed = "frontmatter";
      return;
    }
    if (c === `
`) {
      fm.text += fm.line + c;
      fm.line = "";
      return;
    }
    fm.line += c;
    if (fm.line.length === 3 && fm.line === "---")
      this.closeFm();
  }
  closeFm() {
    const st = this.st;
    const fm = st.fm;
    st.fm = null;
    st.line = newLine();
    const read = readProperties(fm.text.slice(0, -1));
    if (!read.ok) {
      if (read.error === "too-large")
        st.failed = "frontmatter";
      else
        this.acc.badFrontmatter = read.message;
      return;
    }
    if (breaksObsidianReader(read.properties)) {
      st.noMetadata = true;
      return;
    }
    this.acc.properties = read.properties;
    fmFacts(read.properties, (t) => this.acc.tag(t), (t) => this.acc.links.add(t));
  }
  body(c) {
    const st = this.st;
    if (st.fence)
      return this.fenceChar(c);
    const L = st.line;
    if (L.ls) {
      const m = st.inl.m;
      if (m !== "text" && m !== "code")
        L.ls = false;
      else if (L.run === 0 && (c === " " || c === "\t")) {
        L.lead++;
        return;
      } else if ((c === "`" || c === "~") && (L.run === 0 || c === L.fch)) {
        L.fch = c;
        L.run++;
        return;
      } else {
        L.ls = false;
        if (L.run >= 3 && this.openFence())
          return this.fenceChar(c);
        for (let i = 0;i < L.lead; i++)
          this.inline(" ");
        for (let i = 0;i < L.run; i++)
          this.inline(L.fch);
        if (st.failed)
          return;
      }
    }
    this.inline(c);
  }
  openFence() {
    const st = this.st;
    if (st.inl.m === "code") {
      if (st.alt)
        this.adopt();
      else
        st.inl.m = "text";
    }
    const inl = st.inl;
    if (inl.m !== "text")
      return false;
    st.fence = { ch: st.line.fch, len: st.line.run, opening: true, info: "", phase: 0, run: 0 };
    inl.ws = true;
    inl.md = 0;
    return true;
  }
  fenceChar(c) {
    const st = this.st;
    const f = st.fence;
    if (f.opening) {
      if (c === `
`) {
        f.opening = false;
        const word = f.info.trim().split(/\s/)[0].toLowerCase();
        if (CODE_INFOS.has(word))
          this.acc.hasCode = true;
      } else if (f.info.length < 64)
        f.info += c;
      return;
    }
    if (c === `
`) {
      if ((f.phase === 1 || f.phase === 2) && f.run >= f.len) {
        st.fence = null;
        st.line = newLine();
        return;
      }
      f.phase = 0;
      f.run = 0;
      return;
    }
    const ws = c === " " || c === "\t";
    if (f.phase === 0) {
      if (ws)
        return;
      if (c === f.ch) {
        f.phase = 1;
        f.run = 1;
      } else
        f.phase = 3;
    } else if (f.phase === 1) {
      if (c === f.ch)
        f.run++;
      else
        f.phase = ws ? 2 : 3;
    } else if (f.phase === 2 && !ws)
      f.phase = 3;
  }
  inline(c) {
    const st = this.st;
    const L = st.line;
    if (c !== `
` && !isWs(c))
      L.blank = false;
    const alt = st.alt;
    if (alt)
      step(alt.s, c, this.altOut);
    step(st.inl, c, this.out);
    if (c === `
`) {
      if (L.blank)
        this.paragraphBreak();
      st.line = newLine();
    }
  }
  paragraphBreak() {
    const st = this.st;
    const alt = st.alt;
    if (alt && alt.s.m === "code")
      resetCode(alt.s);
    if (st.inl.m === "code") {
      if (alt)
        this.adopt();
      else
        resetCode(st.inl);
    }
  }
  adopt() {
    const st = this.st;
    const a = st.alt;
    st.alt = null;
    if (!a)
      return;
    a.s.noAlt = false;
    a.s.noMath = false;
    st.inl = a.s;
    for (const t of a.tags)
      this.acc.tag(t);
    for (const t of a.links)
      this.acc.links.add(t);
    for (const t of a.embeds)
      this.acc.embeds.add(t);
    if (a.unknown)
      st.failed = "unknown";
  }
}
function resetCode(s) {
  s.m = "text";
  s.ticks = 0;
  s.codeLen = 0;
  s.ws = true;
}

// ../packages/metadata/src/canvas.ts
var UNKNOWN = { ok: false, error: { error: "unknown", message: "canvas is not valid JSON" } };
function canvasFacts(text) {
  let doc;
  try {
    doc = JSON.parse(text);
  } catch {
    return UNKNOWN;
  }
  if (!doc || typeof doc !== "object" || Array.isArray(doc))
    return UNKNOWN;
  const acc = new Acc;
  const nodes = doc.nodes;
  if (nodes !== undefined && !Array.isArray(nodes))
    return UNKNOWN;
  for (const node of nodes ?? []) {
    if (!node || typeof node !== "object")
      continue;
    const n = node;
    if (n.type === "file" && typeof n.file === "string" && n.file.trim())
      acc.embeds.add(n.file.trim());
    else if (n.type === "text" && typeof n.text === "string") {
      const st = newState();
      st.start = false;
      const run = new MdRun(st, acc);
      run.push(n.text);
      run.finish(true);
      const r = result(st, acc);
      if (!r.ok)
        return r;
    }
  }
  return result(newState(), acc);
}

// ../packages/metadata/src/reader.ts
function kindOf(path) {
  const m = /\.([^./\\]+)$/.exec(path.toLowerCase());
  const ext = m ? m[1] : "";
  if (ext === "md")
    return "md";
  if (ext === "canvas")
    return "canvas";
  if (ext === "js")
    return "js";
  return "other";
}
var EMPTY = (hasCode) => ({
  ok: true,
  value: { properties: {}, tags: [], links: [], embeds: [], hasCode }
});
function resumable(start) {
  const st = structuredClone(start);
  if (st.v !== 1)
    return st;
  st.v = 2;
  if (st.fm || st.probe) {
    st.fm = null;
    st.probe = null;
    st.failed ??= "frontmatter";
  }
  return st;
}
function createFactsReader(path, start = START) {
  const st = resumable(start);
  const kind = kindOf(path);
  if (kind === "md") {
    const acc = new Acc;
    const run = new MdRun(st, acc);
    return {
      push: (text) => run.push(text),
      end: (final = false) => {
        run.finish(final);
        return { facts: result(st, acc), endState: structuredClone(st) };
      }
    };
  }
  if (kind === "canvas") {
    let parts = st.canvas ? [st.canvas] : [];
    let size = st.canvas?.length ?? 0;
    return {
      push: (text) => {
        if (st.failed)
          return;
        size += text.length;
        if (size > CANVAS_MAX) {
          st.failed = "unknown";
          parts = [];
          return;
        }
        parts.push(text);
      },
      end: (final = false) => {
        if (st.failed) {
          st.canvas = null;
          return { facts: result(st, new Acc), endState: structuredClone(st) };
        }
        const text = parts.join("");
        st.canvas = text;
        st.start = st.start && text === "";
        let facts = canvasFacts(text);
        if (!facts.ok && !final)
          facts = EMPTY(false);
        return { facts, endState: structuredClone(st) };
      }
    };
  }
  return {
    push: () => {},
    end: () => ({ facts: st.failed ? result(st, new Acc) : EMPTY(kind === "js"), endState: structuredClone(st) })
  };
}
function readFacts(path, text) {
  const r = createFactsReader(path);
  r.push(text);
  return r.end(true).facts;
}
// ../packages/metadata/src/head.ts
var BREAK3 = /\r\n|\r|\n/g;
var OPENING = /---(?:\r\n|\r|\n)/y;
function frontmatterBlock(text) {
  OPENING.lastIndex = text.charCodeAt(0) === 65279 ? 1 : 0;
  if (!OPENING.exec(text))
    return "";
  for (let at = OPENING.lastIndex;; ) {
    BREAK3.lastIndex = at;
    const lineBreak = BREAK3.exec(text);
    if (text.startsWith("---", at))
      return lineBreak ? text.slice(0, lineBreak.index + lineBreak[0].length) : text;
    if (!lineBreak)
      return "";
    at = lineBreak.index + lineBreak[0].length;
  }
}
// ../packages/metadata/src/stored.ts
var FACTS_READER = 3;
function stamp(facts) {
  return { ...facts, reader: FACTS_READER };
}
function storedFacts(read) {
  if (read.ok)
    return stamp(read.value);
  const { error, facts } = read.error;
  return stamp(facts ? { error, ...facts } : { error });
}
function viewFacts(stored) {
  if (!stored || typeof stored !== "object")
    return null;
  if (!("error" in stored))
    return stored;
  const s = stored;
  if (s.error !== "frontmatter" || !Array.isArray(s.tags) || !Array.isArray(s.links) || !Array.isArray(s.embeds))
    return null;
  const facts = { properties: {}, tags: s.tags, links: s.links, embeds: s.embeds, hasCode: s.hasCode === true };
  if (typeof s.reader === "number")
    facts.reader = s.reader;
  return facts;
}

// ../packages/metadata/src/index.ts
var TRUE_STRINGS = new Set(["true", "yes", "1"]);
function isPrivate(properties) {
  for (const [k, v] of Object.entries(properties)) {
    if (k.toLowerCase() !== "private")
      continue;
    if (v === true || v === 1)
      return true;
    if (typeof v === "string" && TRUE_STRINGS.has(v.trim().toLowerCase()))
      return true;
  }
  return false;
}

// ../packages/paths/src/index.ts
var TEXT_EXTENSIONS = new Set([
  "txt",
  "json",
  "canvas",
  "base",
  "css",
  "js",
  "mjs",
  "cjs",
  "ts",
  "yaml",
  "yml",
  "csv",
  "tsv",
  "xml",
  "html",
  "htm",
  "svg",
  "toml",
  "ini",
  "sh",
  "py",
  "tex",
  "bib",
  "org",
  "rst",
  "log"
]);
var DEVICE_FILES = new Set(["workspace.json", "workspace-mobile.json", "workspaces.json"]);
var PLUGIN_CODE = new Set(["main.js", "manifest.json", "styles.css"]);
function isPluginCode(path, configDir) {
  const parts = path.split("/");
  return parts[0] === configDir && (parts[1] === "plugins" && parts.length === 4 && PLUGIN_CODE.has(parts[3]) || parts.length === 2 && parts[1] === "community-plugins.json");
}
function extensionOf2(path) {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot <= 0 ? "" : name.slice(dot + 1).toLowerCase();
}
var within = (path, dir) => path === dir || path.startsWith(dir.endsWith("/") ? dir : dir + "/");
function classifyPath(path, ctx) {
  const parts = path.split("/");
  if (parts[0] === ".oxidian")
    return "device-local";
  if (parts.some((p) => p === ".git" || p === "node_modules"))
    return "skipped";
  if (ctx.gitRepos?.some((dir) => within(path, dir)))
    return "skipped";
  if (ctx.exclusions?.some((dir) => within(path, dir)))
    return "skipped";
  if (ctx.deviceFiles?.some((dir) => within(path, dir)) && !isPluginCode(path, ctx.configDir))
    return "device";
  if (parts[0] === ctx.configDir) {
    const rest = parts.slice(1);
    if (rest.length === 1 && DEVICE_FILES.has(rest[0]))
      return "device";
    if (rest.length === 1 && rest[0] === "community-plugins.json")
      return "shared-plugin-code";
    if (rest.length === 1 && rest[0] === "types.json")
      return "shared-config";
    if (rest[0] === "plugins" && rest.length === 3 && PLUGIN_CODE.has(rest[2]))
      return "shared-plugin-code";
    if (rest[0] === "themes" || rest[0] === "snippets" && rest.length > 1)
      return "shared-config";
    return "personal";
  }
  if (parts[0] === ".trash" || parts[0].startsWith(".") && parts.length > 1)
    return "personal";
  const ext = extensionOf2(path);
  if (ext === "md")
    return "note";
  if (TEXT_EXTENSIONS.has(ext))
    return "text";
  return "binary";
}
var syncs = (cls) => cls !== "skipped" && cls !== "device-local" && cls !== "device";
var adminOnly = (cls) => cls === "shared-plugin-code" || cls === "shared-config";
var scopeOf = (cls) => cls === "personal" ? "person" : "vault";

// src/http/tokens.ts
var keys = new Map;
function hmacKey(secret) {
  let key = keys.get(secret);
  if (!key) {
    key = crypto.subtle.importKey("raw", utf8.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
      "sign",
      "verify"
    ]);
    keys.set(secret, key);
  }
  return key;
}
var fromB64Url = (s) => fromBase64(s.replace(/-/g, "+").replace(/_/g, "/"));
async function issueToken(secret, who, kind, ttlMs, now = Date.now()) {
  const payload = { v: who.vault, p: who.person, d: who.device, k: kind, exp: now + ttlMs };
  const body = toBase64Url(utf8.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), utf8.encode(body)));
  return `${body}.${toBase64Url(sig)}`;
}
async function verifyToken(secret, token, kind, vault, now = Date.now()) {
  const [body, sig] = token.split(".");
  if (!body || !sig)
    return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), fromB64Url(sig), utf8.encode(body));
    if (!ok)
      return null;
    const payload = JSON.parse(utf8.decode(fromB64Url(body)));
    if (payload.k !== kind || payload.v !== vault || payload.exp < now)
      return null;
    return { vault: payload.v, person: payload.p, device: payload.d };
  } catch {
    return null;
  }
}

// src/http/step-up.ts
var STEP_UP_WINDOW_MS = 2 * 60000;
var P256_SPKI_HEAD = [
  48,
  89,
  48,
  19,
  6,
  7,
  42,
  134,
  72,
  206,
  61,
  2,
  1,
  6,
  8,
  42,
  134,
  72,
  206,
  61,
  3,
  1,
  7,
  3,
  66,
  0,
  4
];
var P256_SPKI_LENGTH = P256_SPKI_HEAD.length + 64;
var ECDSA_P256 = { name: "ECDSA", namedCurve: "P-256" };
function stepUpChallenge(vault, device, kind, at) {
  return utf8.encode(`oxidian/step-up/v1/${vault}/${device}/${kind}/${at}`);
}
async function stepUpPublicKey(text) {
  const bytes = fromBase64(text);
  if (bytes.length !== P256_SPKI_LENGTH || P256_SPKI_HEAD.some((b, i) => bytes[i] !== b))
    return null;
  try {
    await crypto.subtle.importKey("spki", bytes, ECDSA_P256, false, ["verify"]);
  } catch (e) {
    if (e instanceof DOMException && e.name === "DataError")
      return null;
    throw e;
  }
  return toBase64Url(bytes);
}
async function stepUpPassed(publicKey, vault, device, kind, stepUp, now) {
  if (!publicKey || Math.abs(now - stepUp.at) > STEP_UP_WINDOW_MS)
    return false;
  const signature = fromBase64(stepUp.signature);
  if (signature.length !== 64)
    return false;
  const key = await crypto.subtle.importKey("spki", fromBase64(publicKey), ECDSA_P256, false, ["verify"]);
  return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, signature, stepUpChallenge(vault, device, kind, stepUp.at));
}

// src/http/bundle.ts
var FRAME_HEAD = 32 + 1 + 8;
var BUNDLE_READS = 4;
function bundlePlan(sizes, maxBytes) {
  let total = 0;
  let full = false;
  return sizes.map((size) => {
    if (size === null || full)
      return null;
    if (total + size > maxBytes) {
      full = true;
      return null;
    }
    total += size;
    return size;
  });
}
function frameHead(hash, size) {
  const head = new Uint8Array(FRAME_HEAD);
  for (let i = 0;i < 32; i++)
    head[i] = parseInt(hash.slice(i * 2, i * 2 + 2), 16);
  head[32] = size === null ? 0 : 1;
  new DataView(head.buffer).setBigUint64(33, BigInt(size ?? 0));
  return head;
}
function bundleResponse(read, hashes, plan) {
  const { readable, writable } = new TransformStream;
  writeFrames(writable.getWriter(), read, hashes, plan);
  return new Response(readable, { headers: { "content-type": "application/octet-stream", "cache-control": "no-store" } });
}
async function writeFrames(writer, read, hashes, plan) {
  const open = new Map;
  let next = 0;
  const fill = () => {
    for (;open.size < BUNDLE_READS && next < plan.length; next++) {
      if (plan[next] === null)
        continue;
      open.set(next, read(hashes[next]).then((blob) => ({ ok: true, blob }), (error) => ({ ok: false, error })));
    }
  };
  let current = null;
  try {
    for (const [i, hash] of hashes.entries()) {
      fill();
      const size = plan[i];
      const outcome = size === null ? null : await open.get(i);
      open.delete(i);
      if (outcome && !outcome.ok)
        throw outcome.error;
      current = outcome?.blob ?? null;
      if (size !== null && (!current || current.size !== size)) {
        console.error("chunk bundle: the store does not match the vault", hash, size, current?.size ?? null);
        await writer.write(frameHead(hash, null));
      } else {
        await writer.write(frameHead(hash, current ? size : null));
        if (current)
          await pipeBody(writer, current.body, size, hash);
      }
      if (current)
        await cancel(current);
      current = null;
    }
    await writer.close();
  } catch (error) {
    console.error("chunk bundle failed", error);
    if (current)
      await cancel(current);
    for (const pending of open.values()) {
      const outcome = await pending;
      if (outcome.ok && outcome.blob)
        await cancel(outcome.blob);
    }
    await writer.abort(error).catch((e) => console.error("chunk bundle: aborting the answer failed", e));
  }
}
async function pipeBody(writer, body, size, hash) {
  if (body instanceof Uint8Array) {
    if (body.byteLength !== size)
      throw new Error(`chunk ${hash}: ${body.byteLength} bytes, not ${size}`);
    await writer.write(body);
    return;
  }
  let sent = 0;
  for await (const piece of body) {
    sent += piece.byteLength;
    if (sent > size)
      throw new Error(`chunk ${hash}: more than ${size} bytes`);
    await writer.write(piece);
  }
  if (sent !== size)
    throw new Error(`chunk ${hash}: ${sent} bytes, not ${size}`);
}
async function cancel(blob) {
  if (blob.body instanceof Uint8Array)
    return;
  await blob.body.cancel().catch((e) => console.error("chunk bundle: cancelling a read failed", e));
}

// src/http/claim.ts
var CLAIM_WINDOW_MS = 60 * 60000;

class ServerSetup {
  store;
  now;
  cached = null;
  constructor(store, now = Date.now) {
    this.store = store;
    this.now = now;
  }
  async state() {
    if (this.cached?.claimed)
      return this.cached;
    const stored = await this.store.get();
    if (stored)
      return this.cached = JSON.parse(stored.value);
    const fresh = { firstSeen: null, secret: randomId(32), claimCode: randomId(18), claimed: false };
    await this.store.putIf(JSON.stringify(fresh), null);
    const again = await this.store.get();
    return this.cached = again ? JSON.parse(again.value) : fresh;
  }
  async secret() {
    return (await this.state()).secret;
  }
  async pageOpened() {
    for (let i = 0;i < 3; i++) {
      const stored = await this.store.get();
      if (!stored) {
        await this.state();
        continue;
      }
      const s = JSON.parse(stored.value);
      if (s.claimed || s.firstSeen !== null)
        return s;
      const next = { ...s, firstSeen: this.now() };
      if (await this.store.putIf(JSON.stringify(next), stored.etag))
        return next;
    }
    return this.state();
  }
  open(s) {
    return !s.claimed && (s.firstSeen === null || this.now() - s.firstSeen < CLAIM_WINDOW_MS);
  }
  async check(code) {
    const s = await this.freshState();
    return !!s && s.firstSeen !== null && this.open(s) && !!code && timingSafeEqual(code, s.claimCode);
  }
  async claim(code, by) {
    const stored = await this.store.get();
    if (!stored)
      return false;
    const s = JSON.parse(stored.value);
    if (!(s.firstSeen !== null && this.open(s) && code && timingSafeEqual(code, s.claimCode)))
      return false;
    const next = { ...s, claimed: true, claimCode: "", claimedBy: by };
    if (!await this.store.putIf(JSON.stringify(next), stored.etag))
      return false;
    this.cached = next;
    return true;
  }
  async retried(vault, publicKey) {
    const by = (await this.freshState())?.claimedBy;
    return by && by.vault === vault && by.publicKey === publicKey ? { personId: by.personId, deviceId: by.deviceId } : null;
  }
  async autoUpdate() {
    return (await this.freshState())?.autoUpdate !== false;
  }
  async setAutoUpdate(on) {
    for (let i = 0;i < 5; i++) {
      const stored = await this.store.get();
      if (!stored) {
        await this.state();
        continue;
      }
      const s = JSON.parse(stored.value);
      const next = { ...s, autoUpdate: on };
      if (await this.store.putIf(JSON.stringify(next), stored.etag)) {
        if (this.cached)
          this.cached = { ...this.cached, autoUpdate: on };
        return;
      }
    }
    throw new Error("bad-request");
  }
  async freshState() {
    const stored = await this.store.get();
    return stored ? JSON.parse(stored.value) : null;
  }
}
function timingSafeEqual(a, b) {
  if (a.length !== b.length)
    return false;
  let diff = 0;
  for (let i = 0;i < a.length; i++)
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
var escape2 = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function setupPage(origin, state, open) {
  const link = `obsidian://oxidian-setup?${new URLSearchParams({ server: origin, code: state.claimCode })}`;
  const body = state.claimed ? `<p>This server is set up. To add a device or a person, use an invite from <b>Oxidian → Settings → Sync</b>.</p>` : open ? `<p>Your Oxidian sync server is running. Finish in Obsidian on the device you'll use most:</p>
			<p><a class="button" href="${escape2(link)}">Open in Obsidian</a></p>
			<p class="small">Nothing happens? In Obsidian, open <b>Settings → Oxidian → Sync → Set up a new vault</b> and paste:<br><code>${escape2(link)}</code></p>
			<p class="small">Whoever uses this first becomes the server's first admin. It works once, within an hour of this page first opening. Until then, anyone who finds this address could claim the server: if Oxidian ever says it's already set up when you didn't, delete the Worker and its R2 bucket in Cloudflare and deploy again.</p>` : `<p>The hour for setting this server up has passed, and nobody claimed it.</p>
			<p class="small">Add a <code>SETUP_KEY</code> secret to the Worker in Cloudflare (Settings → Variables and Secrets) and use it in Oxidian under <b>Settings → Sync → Set up with a setup key</b>. Or delete the Worker and its R2 bucket and deploy again.</p>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Oxidian sync</title><style>
body{font:16px/1.5 system-ui,sans-serif;max-width:34rem;margin:4rem auto;padding:0 1rem;color:#222}
h1{font-size:1.6rem}.button{display:inline-block;background:#7c3aed;color:#fff;padding:.8rem 1.4rem;border-radius:.6rem;text-decoration:none;font-weight:600}
.small{font-size:.9rem;color:#555}code{word-break:break-all;background:#f3f0ff;padding:.1rem .3rem;border-radius:.3rem}
@media (prefers-color-scheme:dark){body{background:#1e1e1e;color:#ddd}.small{color:#aaa}code{background:#2d2640}}
</style></head><body><h1>Oxidian sync</h1>${body}</body></html>`;
}
// ../packages/filters/src/expr.ts
class FilterSyntaxError extends Error {
}
function lex(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      let s = "";
      i++;
      while (i < src.length && src[i] !== c) {
        if (src[i] === "\\" && i + 1 < src.length)
          i++;
        s += src[i++];
      }
      if (src[i] !== c)
        throw new FilterSyntaxError("unterminated string");
      i++;
      out.push({ t: "str", v: s });
      continue;
    }
    if (/[0-9]/.test(c)) {
      const m = /^[0-9]+(\.[0-9]+)?/.exec(src.slice(i));
      out.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      const m = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(src.slice(i));
      out.push({ t: "id", v: m[0] });
      i += m[0].length;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (["&&", "||", "==", "!=", ">=", "<="].includes(two)) {
      out.push({ t: "op", v: two });
      i += 2;
      continue;
    }
    if ("!<>+-().,[]".includes(c)) {
      out.push({ t: "op", v: c });
      i++;
      continue;
    }
    throw new FilterSyntaxError(`unexpected "${c}"`);
  }
  return out;
}
var PRECEDENCE = { "||": 1, "&&": 2, "==": 3, "!=": 3, ">": 4, "<": 4, ">=": 4, "<=": 4, "+": 5, "-": 5 };
function parseExpr(src) {
  const tokens = lex(src);
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (v) => peek()?.t === "op" && peek().v === v;
  const expect = (v) => {
    if (!isOp(v))
      throw new FilterSyntaxError(`expected "${v}"`);
    pos++;
  };
  const args = () => {
    expect("(");
    const list = [];
    if (!isOp(")")) {
      do
        list.push(binary(0));
      while (isOp(",") && ++pos);
    }
    expect(")");
    return list;
  };
  const primary = () => {
    const tok = tokens[pos++];
    if (!tok)
      throw new FilterSyntaxError("unexpected end");
    if (tok.t === "str" || tok.t === "num")
      return { k: "lit", v: tok.v };
    if (tok.t === "op" && tok.v === "(") {
      const e = binary(0);
      expect(")");
      return e;
    }
    if (tok.t === "op" && tok.v === "[") {
      const items = [];
      if (!isOp("]")) {
        do
          items.push(binary(0));
        while (isOp(",") && ++pos);
      }
      expect("]");
      return { k: "list", items };
    }
    if (tok.t === "op" && tok.v === "!")
      return { k: "not", e: postfix(primary()) };
    if (tok.t === "op" && tok.v === "-") {
      const e = postfix(primary());
      return { k: "bin", op: "-", a: { k: "lit", v: 0 }, b: e };
    }
    if (tok.t === "id") {
      if (tok.v === "true" || tok.v === "false")
        return { k: "lit", v: tok.v === "true" };
      if (tok.v === "null")
        return { k: "lit", v: null };
      if (isOp("("))
        return { k: "call", fn: tok.v, args: args() };
      return { k: "name", path: [tok.v] };
    }
    throw new FilterSyntaxError(`unexpected "${tok.v}"`);
  };
  const postfix = (e) => {
    for (;; ) {
      if (isOp(".")) {
        pos++;
        const id = tokens[pos++];
        if (id?.t !== "id")
          throw new FilterSyntaxError('expected a name after "."');
        if (isOp("("))
          e = { k: "method", target: e, name: id.v, args: args() };
        else if (e.k === "name")
          e = { k: "name", path: [...e.path, id.v] };
        else
          e = { k: "method", target: e, name: id.v, args: [] };
      } else if (isOp("[") && e.k === "name") {
        pos++;
        const key = tokens[pos++];
        if (key?.t !== "str")
          throw new FilterSyntaxError("expected a quoted name in [ ]");
        expect("]");
        e = { k: "name", path: [...e.path, key.v] };
      } else
        return e;
    }
  };
  const binary = (min) => {
    let left = postfix(primary());
    for (;; ) {
      const tok = peek();
      if (tok?.t !== "op" || !(tok.v in PRECEDENCE) || PRECEDENCE[tok.v] < min)
        return left;
      pos++;
      const right = binary(PRECEDENCE[tok.v] + 1);
      left = { k: "bin", op: tok.v, a: left, b: right };
    }
  };
  const e = binary(0);
  if (pos !== tokens.length)
    throw new FilterSyntaxError("unexpected text after the expression");
  return e;
}
function walk(e, visit) {
  visit(e);
  switch (e.k) {
    case "list":
      e.items.forEach((x) => walk(x, visit));
      break;
    case "call":
      e.args.forEach((x) => walk(x, visit));
      break;
    case "method":
      walk(e.target, visit);
      e.args.forEach((x) => walk(x, visit));
      break;
    case "not":
      walk(e.e, visit);
      break;
    case "bin":
      walk(e.a, visit);
      walk(e.b, visit);
      break;
  }
}

// ../packages/filters/src/evaluate.ts
var FILE_FIELDS = new Set([
  "file",
  "name",
  "basename",
  "fullname",
  "path",
  "folder",
  "ext",
  "size",
  "mtime",
  "tags",
  "links",
  "embeds",
  "properties"
]);

class FilterEvalError extends Error {
}
var DAY = 86400000;
var isDate = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && "date" in v;
var isFile = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && "file" in v;
var baseName = (path) => path.slice(path.lastIndexOf("/") + 1);
var stripExt = (name) => name.lastIndexOf(".") > 0 ? name.slice(0, name.lastIndexOf(".")) : name;
var folderOf = (path) => path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
var extOf = (path) => {
  const n = baseName(path);
  return n.lastIndexOf(".") > 0 ? n.slice(n.lastIndexOf(".") + 1) : "";
};
function parseDate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(text.trim());
  if (!m)
    return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0));
}
function addDuration(date, text, sign) {
  const m = /^\s*(\d+)\s*([a-zA-Z]*)\s*$/.exec(text);
  if (!m)
    throw new FilterEvalError(`not a duration: "${text}"`);
  const n = +m[1] * sign;
  const unit = m[2];
  const d = new Date(date);
  if (/^(M|months?)$/.test(unit))
    d.setUTCMonth(d.getUTCMonth() + n);
  else if (/^(y|years?)$/i.test(unit))
    d.setUTCFullYear(d.getUTCFullYear() + n);
  else if (/^(w|weeks?)$/i.test(unit))
    return date + n * 7 * DAY;
  else if (/^(d|days?|)$/i.test(unit))
    return date + n * DAY;
  else if (/^(h|hours?)$/i.test(unit))
    return date + n * 3600000;
  else if (/^(m|minutes?)$/.test(unit))
    return date + n * 60000;
  else
    throw new FilterEvalError(`unknown duration unit "${unit}"`);
  return d.getTime();
}
function property(facts, name) {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(facts.properties))
    if (k.toLowerCase() === lower)
      return toValue(v);
  return null;
}
function toValue(v) {
  if (Array.isArray(v))
    return v.map(toValue);
  if (v === undefined)
    return null;
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean" || v === null)
    return v;
  return String(v);
}
function fileField(file, field) {
  switch (field) {
    case "file":
      return { file };
    case "name":
    case "fullname":
      return baseName(file.path);
    case "basename":
      return stripExt(baseName(file.path));
    case "path":
      return file.path;
    case "folder":
      return folderOf(file.path);
    case "ext":
      return extOf(file.path);
    case "size":
      return file.size ?? null;
    case "mtime":
      return file.mtime === undefined ? null : { date: file.mtime };
    case "tags":
      return file.facts.tags;
    case "links":
    case "embeds":
      return file.facts[field];
    case "properties":
      return Object.keys(file.facts.properties);
  }
  throw new FilterEvalError(`unknown file field "${field}"`);
}
function linkMatches(target, path) {
  const t = target.toLowerCase().replace(/^\.?\//, "");
  const p = path.toLowerCase();
  return t === p || t + ".md" === p || t === baseName(p) || t + ".md" === baseName(p);
}
var tagMatches = (have, want) => {
  const h = have.toLowerCase().replace(/^#/, "");
  const w = want.toLowerCase().replace(/^#/, "");
  return h === w || h.startsWith(w + "/");
};
function eq(a, b) {
  if (isDate(a) || isDate(b)) {
    const x = asDate(a);
    const y = asDate(b);
    return x !== null && x === y;
  }
  if (Array.isArray(a) || Array.isArray(b))
    return JSON.stringify(a) === JSON.stringify(b);
  if (typeof a === "number" && typeof b === "string")
    return a === Number(b);
  if (typeof b === "number" && typeof a === "string")
    return b === Number(a);
  return a === b;
}
function asDate(v) {
  if (isDate(v))
    return v.date;
  if (typeof v === "string")
    return parseDate(v);
  return null;
}
function compare(a, b) {
  if (isDate(a) || isDate(b)) {
    const x = asDate(a);
    const y = asDate(b);
    return x === null || y === null ? null : x - y;
  }
  if (typeof a === "number" && typeof b === "number")
    return a - b;
  if (typeof a === "string" && typeof b === "string")
    return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === "number" && typeof b === "string" && b.trim() !== "" && !isNaN(+b))
    return a - +b;
  if (typeof b === "number" && typeof a === "string" && a.trim() !== "" && !isNaN(+a))
    return +a - b;
  return null;
}
var truthy = (v) => Array.isArray(v) ? v.length > 0 : isDate(v) || isFile(v) ? true : v !== null && v !== false && v !== "" && v !== 0;
var contains = (hay, needle) => {
  if (Array.isArray(hay))
    return hay.some((x) => typeof x === "string" && typeof needle === "string" ? x.toLowerCase() === needle.toLowerCase() : eq(x, needle));
  if (typeof hay === "string" && typeof needle === "string")
    return hay.toLowerCase().includes(needle.toLowerCase());
  return false;
};
function evaluate(e, file, ctx) {
  const ev = (x) => evaluate(x, file, ctx);
  switch (e.k) {
    case "lit":
      return e.v;
    case "list":
      return e.items.map(ev);
    case "name": {
      const [head, ...rest] = e.path;
      let subject = file;
      let path = rest;
      if (head === "this") {
        if (!ctx.this)
          return null;
        subject = ctx.this;
        if (!rest.length)
          return { file: subject };
      } else if (head !== "file" && head !== "note")
        path = e.path;
      if (head === "file" || head === "this" && rest[0] === "file") {
        const fields = head === "file" ? rest : rest.slice(1);
        if (!fields.length)
          return { file: subject };
        return fileField(subject, fields[0].toLowerCase());
      }
      if (head === "note" || head === "this")
        return path.length ? property(subject.facts, path.join(".")) : null;
      return property(subject.facts, path.join("."));
    }
    case "call":
      return call(e.fn, e.args.map(ev), ctx);
    case "method":
      return method(e, file, ctx);
    case "not":
      return !truthy(ev(e.e));
    case "bin": {
      if (e.op === "&&")
        return truthy(ev(e.a)) && truthy(ev(e.b));
      if (e.op === "||")
        return truthy(ev(e.a)) || truthy(ev(e.b));
      const a = ev(e.a);
      const b = ev(e.b);
      return operate(e.op, a, b);
    }
  }
}
function operate(op, a, b) {
  if (op === "==")
    return eq(a, b);
  if (op === "!=")
    return !eq(a, b);
  if (op === "+" || op === "-") {
    const sign = op === "+" ? 1 : -1;
    const da = asDate(a);
    if (isDate(a) && typeof b === "string")
      return { date: addDuration(a.date, b, sign) };
    if (da !== null && isDate(b))
      return op === "-" ? da - b.date : null;
    if (typeof a === "number" && typeof b === "number")
      return a + sign * b;
    if (op === "+" && typeof a === "string")
      return a + String(b ?? "");
    return null;
  }
  const c = compare(a, b);
  if (c === null)
    return false;
  return op === ">" ? c > 0 : op === "<" ? c < 0 : op === ">=" ? c >= 0 : c <= 0;
}
function call(fn, args, ctx) {
  const now = (ctx.now ?? Date.now()) + (ctx.zoneOffset ?? 0) * 60000;
  switch (fn) {
    case "today":
      return { date: Math.floor(now / DAY) * DAY };
    case "now":
      return { date: now };
    case "date": {
      const d = typeof args[0] === "string" ? parseDate(args[0]) : null;
      return d === null ? null : { date: d };
    }
    case "if":
      return truthy(args[0]) ? args[1] ?? null : args[2] ?? null;
  }
  throw new FilterEvalError(`unknown function "${fn}"`);
}
function method(e, file, ctx) {
  const args = e.args.map((x) => evaluate(x, file, ctx));
  if (e.target.k === "name" && (e.target.path[0] === "file" || e.target.path[0] === "this" && e.target.path[1] === "file")) {
    const subject = e.target.path[0] === "this" ? ctx.this : file;
    if (!subject)
      return false;
    switch (e.name) {
      case "hasTag":
        return args.some((t) => typeof t === "string" && subject.facts.tags.some((have) => tagMatches(have, t)));
      case "inFolder":
        return args.some((f) => typeof f === "string" && (f === "" || subject.path.toLowerCase().startsWith(f.toLowerCase().replace(/\/$/, "") + "/")));
      case "hasProperty":
        return args.some((p) => typeof p === "string" && Object.keys(subject.facts.properties).some((k) => k.toLowerCase() === p.toLowerCase()));
      case "hasLink":
        return args.some((t) => {
          const path = isFile(t) ? t.file.path : typeof t === "string" ? t : null;
          return !!path && [...subject.facts.links, ...subject.facts.embeds].some((l) => linkMatches(l, path) || linkMatches(path, l));
        });
    }
  }
  const target = evaluate(e.target, file, ctx);
  switch (e.name) {
    case "contains":
      return contains(target, args[0] ?? null);
    case "containsAny":
      return args.some((a) => contains(target, a));
    case "containsAll":
      return args.every((a) => contains(target, a));
    case "startsWith":
      return typeof target === "string" && typeof args[0] === "string" && target.toLowerCase().startsWith(args[0].toLowerCase());
    case "endsWith":
      return typeof target === "string" && typeof args[0] === "string" && target.toLowerCase().endsWith(args[0].toLowerCase());
    case "isEmpty":
      return !truthy(target);
    case "lower":
      return typeof target === "string" ? target.toLowerCase() : target;
    case "length":
      return Array.isArray(target) || typeof target === "string" ? target.length : null;
  }
  throw new FilterEvalError(`unknown method "${e.name}"`);
}

// ../packages/filters/src/bases/parse.ts
var TWO_CHAR_OPS = ["&&", "||", "==", "!=", "<=", ">="];
var ONE_CHAR_OPS = "!<>+-*/%().,[]";
var isNameStart = (c) => /[A-Za-z_$]/.test(c) || c.codePointAt(0) >= 161;
var isNameChar = (c) => isNameStart(c) || /[0-9]/.test(c);
var endsOperand = (tok) => !!tok && (tok.t !== "op" || tok.v === ")" || tok.v === "]");
function lex2(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/[ \t\n\r]/.test(c)) {
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      const end = stringEnd(src, i);
      out.push({ t: "str", v: decodeString(src.slice(i, end)) });
      i = end;
      continue;
    }
    const number = /^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)/.exec(src.slice(i));
    if (number) {
      out.push({ t: "num", v: parseFloat(number[0]) });
      i += number[0].length;
      continue;
    }
    if (c === "/" && !endsOperand(out[out.length - 1])) {
      const regex = regexToken(src, i);
      out.push({ t: "regex", pattern: regex.pattern, flags: regex.flags });
      i = regex.end;
      continue;
    }
    if (isNameStart(String.fromCodePoint(src.codePointAt(i)))) {
      let name = "";
      while (i < src.length) {
        const ch = String.fromCodePoint(src.codePointAt(i));
        if (!isNameChar(ch))
          break;
        name += ch;
        i += ch.length;
      }
      out.push(name === "null" ? { t: "word", v: null } : name === "true" || name === "false" ? { t: "word", v: name === "true" } : { t: "id", v: name });
      continue;
    }
    const two = src.slice(i, i + 2);
    if (TWO_CHAR_OPS.includes(two)) {
      out.push({ t: "op", v: two });
      i += 2;
      continue;
    }
    if (ONE_CHAR_OPS.includes(c)) {
      out.push({ t: "op", v: c });
      i++;
      continue;
    }
    throw new FilterSyntaxError(`unexpected "${c}"`);
  }
  return out;
}
function stringEnd(src, start) {
  const quote = src[start];
  let i = start + 1;
  while (i < src.length && src[i] !== quote)
    i += src[i] === "\\" ? 2 : 1;
  if (i >= src.length)
    throw new FilterSyntaxError("unterminated string");
  return i + 1;
}
function decodeString(token) {
  let json = token;
  if (token[0] === "'") {
    const body = token.slice(1, -1).replace(/\\'/g, "'").split("\\\"").map((part) => part.replace(/"/g, "\\\"")).join("\\\"");
    json = `"${body}"`;
  }
  try {
    return JSON.parse(json);
  } catch {
    throw new FilterSyntaxError(`a string Obsidian can't read: ${token}`);
  }
}
function regexToken(src, start) {
  let i = start + 1;
  let inClass = false;
  while (i < src.length && (inClass || src[i] !== "/")) {
    if (src[i] === `
`)
      break;
    if (src[i] === "\\")
      i++;
    else if (src[i] === "[")
      inClass = true;
    else if (src[i] === "]")
      inClass = false;
    i++;
  }
  if (i >= src.length || src[i] !== "/" || i === start + 1)
    throw new FilterSyntaxError("unterminated regular expression");
  const pattern = src.slice(start + 1, i);
  const flags = /^[dgimsuyv]*/.exec(src.slice(i + 1))[0];
  try {
    new RegExp(pattern, flags);
  } catch {
    throw new FilterSyntaxError(`a regular expression JavaScript refuses: /${pattern}/${flags}`);
  }
  return { pattern, flags, end: i + 1 + flags.length };
}
var LEVEL = {
  "||": 1,
  "&&": 2,
  "==": 3,
  "!=": 3,
  "<": 4,
  ">": 4,
  "<=": 4,
  ">=": 4,
  "+": 5,
  "-": 5,
  "*": 6,
  "/": 6,
  "%": 6
};
function parseBases(src) {
  const tokens = lex2(src);
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (v) => peek()?.t === "op" && peek().v === v;
  const expect = (v) => {
    if (!isOp(v))
      throw new FilterSyntaxError(`expected "${v}"`);
    pos++;
  };
  const list = (close) => {
    const items = [];
    if (isOp(close))
      return items;
    for (;; ) {
      items.push(binary(0));
      if (!isOp(","))
        return items;
      pos++;
    }
  };
  const primary = () => {
    const tok = tokens[pos++];
    if (!tok)
      throw new FilterSyntaxError("unexpected end");
    if (tok.t === "num" || tok.t === "str" || tok.t === "word")
      return { k: "lit", v: tok.v };
    if (tok.t === "regex")
      return { k: "regex", pattern: tok.pattern, flags: tok.flags };
    if (tok.t === "id")
      return { k: "ident", name: tok.v };
    if (tok.v === "(") {
      const e = binary(0);
      expect(")");
      return e;
    }
    if (tok.v === "[") {
      const items = list("]");
      expect("]");
      return { k: "list", items };
    }
    throw new FilterSyntaxError(`unexpected "${tok.v}"`);
  };
  const postfix = (e) => {
    for (;; ) {
      if (isOp(".")) {
        pos++;
        const name = tokens[pos++];
        if (name?.t !== "id")
          throw new FilterSyntaxError('expected a name after "."');
        e = { k: "member", target: e, name: name.v };
      } else if (isOp("[")) {
        pos++;
        const index = binary(0);
        expect("]");
        e = { k: "index", target: e, index };
      } else if (isOp("(")) {
        pos++;
        const args = list(")");
        expect(")");
        if (e.k === "ident")
          e = { k: "call", name: e.name, subject: null, args };
        else if (e.k === "member")
          e = { k: "call", name: e.name, subject: e.target, args };
        else
          throw new FilterSyntaxError("only a name or a .name can be called");
      } else
        return e;
    }
  };
  const unary = () => {
    if (isOp("!")) {
      pos++;
      return { k: "not", e: unary() };
    }
    if (isOp("-")) {
      pos++;
      return { k: "neg", e: unary() };
    }
    return postfix(primary());
  };
  const binary = (min) => {
    let left = unary();
    for (;; ) {
      const tok = peek();
      if (tok?.t !== "op" || !(tok.v in LEVEL) || LEVEL[tok.v] < min)
        return left;
      pos++;
      const right = binary(LEVEL[tok.v] + 1);
      left = { k: "bin", op: tok.v, a: left, b: right };
    }
  };
  const e = binary(0);
  if (pos !== tokens.length)
    throw new FilterSyntaxError("unexpected text after the expression");
  return e;
}
function walkBases(e, visit) {
  visit(e);
  switch (e.k) {
    case "list":
      e.items.forEach((x) => walkBases(x, visit));
      break;
    case "member":
      walkBases(e.target, visit);
      break;
    case "index":
      walkBases(e.target, visit);
      walkBases(e.index, visit);
      break;
    case "call":
      if (e.subject)
        walkBases(e.subject, visit);
      e.args.forEach((x) => walkBases(x, visit));
      break;
    case "not":
    case "neg":
      walkBases(e.e, visit);
      break;
    case "bin":
      walkBases(e.a, visit);
      walkBases(e.b, visit);
      break;
  }
}

// ../packages/filters/src/bases/dates.ts
var DAY2 = 86400000;
var MINUTE = 60000;
function unsure(what) {
  throw new FilterEvalError(`not read as Obsidian reads it: ${what}`);
}
var toWall = (instant, offsetAt) => instant + offsetAt(instant) * MINUTE;
function toInstant(wall, offsetAt) {
  const before = offsetAt(wall - DAY2);
  const after = offsetAt(wall + DAY2);
  const fits = [...new Set([before, after])].map((o) => wall - o * MINUTE).filter((at) => toWall(at, offsetAt) === wall);
  return fits.length ? Math.min(...fits) : wall - before * MINUTE;
}
function wallOf(year, month, day, hours = 0, minutes = 0, seconds = 0, ms = 0) {
  const d = new Date(0);
  d.setUTCFullYear(year, month, day);
  d.setUTCHours(hours, minutes, seconds, ms);
  return d.getTime();
}
var DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
var DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})([ T])(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}(?::?\d{2})?)?$/;
function parseDateText(text, offsetAt) {
  const day = DATE_ONLY.exec(text);
  if (day)
    return { instant: toInstant(checkedWall(+day[1], +day[2], +day[3], 0, 0, 0, 0), offsetAt), time: false };
  const m = DATE_TIME.exec(text);
  if (!m)
    return null;
  const [, y, mo, d, sep, h, mi, s, fraction, zone] = m;
  if (fraction && fraction.length > 3)
    return unsure("a date-time with more than milliseconds");
  if ((fraction || zone) && sep === " ")
    return unsure("a date-time with a space and a fraction or zone");
  const ms = fraction ? +fraction.padEnd(3, "0") : 0;
  const wall = checkedWall(+y, +mo, +d, +h, +mi, +(s ?? 0), ms);
  if (!zone)
    return { instant: toInstant(wall, offsetAt), time: true };
  if (zone !== "Z" && !/^[+-]\d{2}:\d{2}$/.test(zone))
    return unsure("a time zone written without a colon");
  const offset = zone === "Z" ? 0 : (zone[0] === "-" ? -1 : 1) * (+zone.slice(1, 3) * 60 + +zone.slice(4, 6));
  return { instant: wall - offset * MINUTE, time: true };
}
function checkedWall(year, month, day, hours, minutes, seconds, ms) {
  const days = new Date(wallOf(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || day < 1 || day > days || hours > 23 || minutes > 59 || seconds > 59)
    return unsure("a date out of range");
  return wallOf(year, month - 1, day, hours, minutes, seconds, ms);
}
function printDate(wall) {
  const d = new Date(wall);
  return `${String(d.getUTCFullYear()).padStart(4, "0")}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}
function printTime(wall) {
  const d = new Date(wall);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
}
var pad2 = (n) => String(n).padStart(2, "0");
var ISO_DURATION = /P(?:([.,\d]+)Y)?(?:([.,\d]+)M)?(?:([.,\d]+)W)?(?:([.,\d]+)D)?T(?:([.,\d]+)H)?(?:([.,\d]+)M)?(?:([.,\d]+)S)?/;
var UNIT_DURATION = /^(-?\d+) ?([dhmswMy]|(?:second|minute|hour|day|week|month|year)s?)$/;
function parseDuration(text) {
  const iso = ISO_DURATION.exec(text);
  if (iso) {
    const n = (part) => part === undefined ? 0 : parseInt(part);
    const parts = { years: n(iso[1]), months: n(iso[2]), days: n(iso[3]) * 7 + n(iso[4]), hours: n(iso[5]), minutes: n(iso[6]), seconds: n(iso[7]), milliseconds: 0 };
    if (Object.values(parts).some(Number.isNaN))
      return unsure("a duration part that is no number");
    return parts;
  }
  const one = UNIT_DURATION.exec(text);
  if (!one)
    return null;
  const n = parseFloat(one[1]);
  const unit = one[2];
  const parts = { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, milliseconds: 0 };
  if (/^(y|years?)$/.test(unit))
    parts.years = n;
  else if (/^(M|months?)$/.test(unit))
    parts.months = n;
  else if (/^(w|weeks?)$/.test(unit))
    parts.days = n * 7;
  else if (/^(d|days?)$/.test(unit))
    parts.days = n;
  else if (/^(h|hours?)$/.test(unit))
    parts.hours = n;
  else if (/^(m|minutes?)$/.test(unit))
    parts.minutes = n;
  else
    parts.seconds = n;
  return parts;
}
function addDuration2(instant, d, sign, offsetAt) {
  let at = instant;
  const step = (amount, get, set) => {
    if (amount === 0)
      return;
    const local = new Date(toWall(at, offsetAt));
    const value = Math.trunc(get(local) + sign * amount);
    if (!Number.isFinite(value))
      unsure("a date moved by no number");
    set(local, value);
    at = toInstant(local.getTime(), offsetAt);
  };
  step(d.years, (x) => x.getUTCFullYear(), (x, v) => x.setUTCFullYear(v));
  step(d.months, (x) => x.getUTCMonth(), (x, v) => x.setUTCMonth(v));
  step(d.days, (x) => x.getUTCDate(), (x, v) => x.setUTCDate(v));
  step(d.hours, (x) => x.getUTCHours(), (x, v) => x.setUTCHours(v));
  step(d.minutes, (x) => x.getUTCMinutes(), (x, v) => x.setUTCMinutes(v));
  step(d.seconds, (x) => x.getUTCSeconds(), (x, v) => x.setUTCSeconds(v));
  step(d.milliseconds, (x) => x.getUTCMilliseconds(), (x, v) => x.setUTCMilliseconds(v));
  return { instant: at, timed: d.hours !== 0 || d.minutes !== 0 || d.seconds !== 0 || d.milliseconds !== 0 };
}
var FORMAT_TOKEN = /(\[[^[]*\])|(\\?)(?:([Hh]mm(?:ss)?|Mo|MM?M?M?|Do|DDDo|DD?D?D?|ddd?d?|do?|w[o|w]?|W[o|W]?|Qo?|N{1,5}|YYYYYY|YYYYY|YYYY|YY|y{2,4}|yo?|gg(?:ggg?)?|GG(?:GGG?)?|e|E|a|A|hh?|HH?|kk?|mm?|ss?|S{1,9}|x|X|zz?|ZZ?)|(.))/g;
var LOCAL_TOKEN = /\[[^[]*\]|\\?(?:LTS|LT|LL?L?L?|l{1,4})/g;
function formatDate(format, wall, instant, offset) {
  for (const m of format.matchAll(LOCAL_TOKEN))
    if (!m[0].startsWith("[") && !m[0].startsWith("\\"))
      unsure(`the date format "${m[0]}"`);
  const d = new Date(wall);
  const fields = {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
    hours: d.getUTCHours(),
    minutes: d.getUTCMinutes(),
    seconds: d.getUTCSeconds(),
    ms: d.getUTCMilliseconds()
  };
  const dayOfYear = Math.round((wallOf(fields.year, fields.month - 1, fields.day) - wallOf(fields.year, 0, 1)) / DAY2) + 1;
  const zero = (n, width) => (n < 0 ? "-" : "") + String(Math.abs(n)).padStart(width, "0");
  const h12 = fields.hours % 12 || 12;
  const zoneText = (sep) => {
    const abs = Math.abs(offset);
    return (offset < 0 ? "-" : "+") + zero(Math.trunc(abs / 60), 2) + sep + zero(abs % 60, 2);
  };
  const write = {
    M: () => String(fields.month),
    MM: () => zero(fields.month, 2),
    D: () => String(fields.day),
    DD: () => zero(fields.day, 2),
    DDD: () => String(dayOfYear),
    DDDD: () => zero(dayOfYear, 3),
    d: () => String(fields.weekday),
    E: () => String(fields.weekday || 7),
    Q: () => String(Math.ceil(fields.month / 3)),
    YY: () => zero(fields.year % 100, 2),
    YYYY: () => zero(fields.year, 4),
    H: () => String(fields.hours),
    HH: () => zero(fields.hours, 2),
    h: () => String(h12),
    hh: () => zero(h12, 2),
    k: () => String(fields.hours || 24),
    kk: () => zero(fields.hours || 24, 2),
    m: () => String(fields.minutes),
    mm: () => zero(fields.minutes, 2),
    s: () => String(fields.seconds),
    ss: () => zero(fields.seconds, 2),
    Hmm: () => `${fields.hours}${zero(fields.minutes, 2)}`,
    Hmmss: () => `${fields.hours}${zero(fields.minutes, 2)}${zero(fields.seconds, 2)}`,
    hmm: () => `${h12}${zero(fields.minutes, 2)}`,
    hmmss: () => `${h12}${zero(fields.minutes, 2)}${zero(fields.seconds, 2)}`,
    X: () => String(Math.floor(instant / 1000)),
    x: () => String(instant),
    Z: () => zoneText(":"),
    ZZ: () => zoneText("")
  };
  let out = "";
  for (const [, literal, escaped, token, other] of format.matchAll(FORMAT_TOKEN)) {
    if (literal !== undefined)
      out += literal.slice(1, -1);
    else if (escaped)
      out += (token ?? other).replace(/\\/g, "");
    else if (other !== undefined)
      out += other;
    else if (/^S{1,9}$/.test(token)) {
      const n = token.length;
      const digits = n < 3 ? Math.trunc(fields.ms / 10 ** (3 - n)) : fields.ms * 10 ** (n - 3);
      out += String(digits).padStart(n, "0");
    } else if (Object.hasOwn(write, token))
      out += write[token]();
    else
      unsure(`the date format token "${token}"`);
  }
  return out;
}

// ../packages/filters/src/bases/work.ts
var MAX_SIZE = 1e6;

class WorkBudget {
  left;
  parent;
  constructor(left, parent = null) {
    this.left = left;
    this.parent = parent;
  }
  spend(units) {
    if (!(units > 0))
      return;
    this.left -= units;
    if (this.left < 0)
      unsure("a filter that needs more work than the server allows");
    this.parent?.spend(units);
  }
}
var meter = null;
function metered(m, fn) {
  const previous = meter;
  meter = m;
  try {
    return fn();
  } finally {
    meter = previous;
  }
}
function charge(units) {
  meter?.spend(units);
}
function chars(length) {
  charge(length / 16);
}
function reading(length) {
  charge(length / 256);
}
function building(length) {
  if (length > MAX_SIZE)
    unsure("a text or list too long to build");
  chars(length);
}

// ../packages/filters/src/bases/links.ts
var lastPart = (path) => path.slice(path.lastIndexOf("/") + 1);
var parentOf = (path) => path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
var withoutSubpath = (linkpath) => linkpath.includes("#") ? linkpath.slice(0, linkpath.indexOf("#")) : linkpath;
function resolveLinkpath(vault, linkpath, sourcePath) {
  charge(4);
  if (linkpath === "" && sourcePath)
    return vault.file(sourcePath) ? sourcePath : null;
  if (linkpath.startsWith("file:"))
    return null;
  let wanted = linkpath.toLowerCase();
  let candidates = [];
  if (lastPart(wanted).includes("."))
    candidates = vault.named(lastPart(wanted));
  if (!candidates.length) {
    wanted = (linkpath + ".md").toLowerCase();
    candidates = vault.named(lastPart(wanted));
  }
  if (!candidates.length)
    return null;
  charge(candidates.length);
  if (lastPart(wanted) === wanted && candidates.length === 1)
    return candidates[0];
  let folder = parentOf(sourcePath).toLowerCase();
  if (wanted.startsWith("./") || wanted.startsWith("../")) {
    if (wanted.startsWith("./../"))
      wanted = wanted.slice(2);
    if (wanted.startsWith("./")) {
      if (folder !== "")
        folder += "/";
      wanted = folder + wanted.slice(2);
    } else {
      while (wanted.startsWith("../")) {
        wanted = wanted.slice(3);
        folder = parentOf(folder);
      }
      if (folder !== "")
        folder += "/";
      wanted = folder + wanted;
    }
    const exact = exactly(candidates, wanted);
    if (exact)
      return exact;
  }
  if (wanted.startsWith("/"))
    wanted = wanted.slice(1);
  const exact = exactly(candidates, wanted);
  if (exact)
    return exact;
  if (linkpath.startsWith("/"))
    return null;
  const near = [];
  const far = [];
  for (const path of candidates) {
    const lower = path.toLowerCase();
    if (lower.endsWith(wanted))
      (lower.startsWith(folder) ? near : far).push(path);
  }
  return shortest(near.length ? near : far);
}
function exactly(candidates, wanted) {
  const hits = candidates.filter((path) => path.toLowerCase() === wanted);
  if (hits.length > 1)
    return unsure("a link two files answer to");
  return hits[0] ?? null;
}
function shortest(paths) {
  if (!paths.length)
    return null;
  const min = Math.min(...paths.map((p) => p.length));
  const hits = paths.filter((p) => p.length === min);
  if (hits.length > 1)
    return unsure("a link two files answer to equally");
  return hits[0];
}

// ../packages/filters/src/bases/regex.ts
var MAX_CHOICES = 64;
var MAX_TEXT = 1000;
var SMALL_REPEAT = 20;
var STEPS_PER_UNIT = 64;
var BRACES = /\{(\d+)(,(\d*))?\}/y;
function patternShape(pattern, flags = "") {
  if (flags.includes("v"))
    return null;
  if (/\\[1-9]|\\k</.test(pattern))
    return null;
  let choices = 1;
  let unbounded = 0;
  let width = pattern.length;
  let inClass = false;
  let afterGroup = false;
  const alternatives = [1];
  for (let i = 0;i < pattern.length; i++) {
    const c = pattern[i];
    if (c === "\\") {
      i++;
      afterGroup = false;
      continue;
    }
    if (inClass) {
      if (c === "]")
        inClass = false;
      continue;
    }
    if (c === "[") {
      inClass = true;
      afterGroup = false;
      continue;
    }
    if (c === "(") {
      if (pattern[i + 1] === "?") {
        const kind = pattern[i + 2];
        const lookbehind = kind === "<" && (pattern[i + 3] === "=" || pattern[i + 3] === "!");
        if (kind === "=" || kind === "!" || lookbehind)
          return null;
        const end = pattern.indexOf(kind === "<" ? ">" : ":", i + 2);
        if (end === -1)
          return null;
        i = end;
      }
      alternatives.push(1);
      afterGroup = false;
      continue;
    }
    if (c === "|") {
      alternatives[alternatives.length - 1]++;
      afterGroup = false;
      continue;
    }
    if (c === ")") {
      if (alternatives.length === 1)
        return null;
      choices *= alternatives.pop();
      afterGroup = true;
      continue;
    }
    let least;
    let most;
    let end = i;
    BRACES.lastIndex = i;
    const braces = c === "{" ? BRACES.exec(pattern) : null;
    if (c === "*" || c === "+" || c === "?") {
      least = c === "+" ? 1 : 0;
      most = c === "?" ? 1 : Infinity;
    } else if (braces) {
      const [whole, from, comma, to] = braces;
      least = +from;
      most = comma === undefined ? least : to === "" ? Infinity : +to;
      end = i + whole.length - 1;
    } else {
      afterGroup = false;
      continue;
    }
    if (afterGroup && most > 1)
      return null;
    if (most > SMALL_REPEAT)
      unbounded++;
    else {
      choices *= most - least + 1;
      width += most;
    }
    if (pattern[end + 1] === "?")
      end++;
    i = end;
    afterGroup = false;
  }
  if (inClass || alternatives.length !== 1)
    return null;
  choices *= alternatives[0];
  if (unbounded > 1 || choices > MAX_CHOICES)
    return null;
  return { choices, unbounded: unbounded === 1, width };
}
function regexSafety(regex, text) {
  const shape = regex.shape;
  if (!shape || text.length > MAX_TEXT)
    return unsure("a regular expression the server would not risk running");
  const places = text.length + 1;
  charge(places * shape.choices * (shape.unbounded ? places : 1) * shape.width / STEPS_PER_UNIT);
  return regex.regexp;
}

// ../packages/filters/src/bases/note-facts.ts
var SCHEME = /^\s*[A-Za-z][A-Za-z0-9+.-]+:/;
var ADDRESS_SCHEME = /\s*<?[A-Za-z][A-Za-z0-9+.-]+:/y;
var LONGEST_TARGET = 4000;
var DEFINITION = /^ {0,3}\[(?!\^)[^\]\n]+\]:/m;
function plainTarget(target) {
  return target.trim() !== "" && target.length <= LONGEST_TARGET && !/[[\]\\<\u00A0]/.test(target) && !SCHEME.test(target) && target === target.normalize("NFC");
}
function bodyLinksAgree(text, from) {
  if (/obsidian:/i.test(text) || DEFINITION.test(text) || /\r(?!\n)/.test(text))
    return false;
  let at = text.indexOf("[[", from);
  let newline = text.indexOf(`
`, at);
  let close = text.indexOf("]]", at);
  while (at !== -1) {
    if (newline !== -1 && newline < at)
      newline = text.indexOf(`
`, at);
    if (close !== -1 && close < at + 2)
      close = text.indexOf("]]", at + 2);
    if (close === -1 || newline !== -1 && newline < close) {
      if (newline === -1)
        break;
      at = text.indexOf("[[", newline + 1);
      continue;
    }
    const inner = text.slice(at + 2, close);
    const cut = inner.search(/[|#]/);
    if (!plainTarget(cut === -1 ? inner : inner.slice(0, cut)))
      return false;
    at = text.indexOf("[[", close + 2);
  }
  for (let at = text.indexOf("](", from);at !== -1; at = text.indexOf("](", at + 2)) {
    ADDRESS_SCHEME.lastIndex = at + 2;
    if (!ADDRESS_SCHEME.test(text))
      return false;
  }
  return true;
}
var OPENING2 = /---\r?\n/y;
function bodyStart(text) {
  OPENING2.lastIndex = text.charCodeAt(0) === 65279 ? 1 : 0;
  if (!OPENING2.test(text))
    return 0;
  for (let line = OPENING2.lastIndex;line > 0; line = text.indexOf(`
`, line) + 1) {
    if (text.startsWith("---", line))
      return line + 3;
  }
  return 0;
}
function linksAsObsidian(text, properties) {
  reading(text.length);
  return bodyLinksAgree(text, bodyStart(text)) && frontmatterLinksAgree(properties);
}
function frontmatterLinksAgree(properties) {
  const left = [properties];
  while (left.length) {
    const value = left.pop();
    if (typeof value === "string") {
      if (mayLinkToNothing(value))
        return false;
    } else if (value && typeof value === "object") {
      for (const item of Array.isArray(value) ? value : Object.values(value))
        left.push(item);
    }
  }
  return true;
}
var EMPTY_ADDRESS = /\s*<?\s*[#%)>]/y;
function mayLinkToNothing(text) {
  if (text.startsWith("[[") && text.endsWith("]]")) {
    const inner = text.slice(2, -2);
    const bar = inner.indexOf("|");
    let target = (bar > 0 ? inner.slice(0, bar) : inner).trim();
    if (target.endsWith("\\"))
      target = target.slice(0, -1);
    return target.trim().split("#")[0] === "";
  }
  if (!text.startsWith("[") || !text.endsWith(")"))
    return false;
  for (let at = text.indexOf("](");at !== -1; at = text.indexOf("](", at + 2)) {
    EMPTY_ADDRESS.lastIndex = at + 2;
    if (EMPTY_ADDRESS.test(text))
      return true;
  }
  return false;
}

// ../packages/filters/src/bases/values.ts
class BasesError extends Error {
}
function obsidianThrows(message) {
  throw new BasesError(message);
}

class BValue {
  static typeName = "Any";
  field(_name) {
    return null;
  }
  same(_other) {
    return false;
  }
  loose(_other) {
    return false;
  }
}

class NullValue extends BValue {
  static typeName = "Null";
  isTruthy() {
    return false;
  }
  text() {
    return "null";
  }
  same() {
    return true;
  }
}
var NULL = new NullValue;

class ErrorValue extends BValue {
  message;
  static typeName = "Error";
  constructor(message) {
    super();
    this.message = message;
  }
  isTruthy() {
    return false;
  }
  text() {
    return `Error: ${this.message}`;
  }
  same(other) {
    return other.message === this.message;
  }
}

class PrimitiveValue extends BValue {
  data;
  constructor(data) {
    super();
    this.data = data;
  }
  raw() {
    return this.data;
  }
  isTruthy() {
    return !!this.raw();
  }
  text() {
    return String(this.raw());
  }
  same(other) {
    return other.raw() === this.raw();
  }
  loose(other) {
    if (other instanceof LinkValue && other.stripped && typeof this.raw() === "string")
      return other.writtenAs(this.raw());
    return other instanceof PrimitiveValue && this.raw() == other.raw();
  }
}

class TextValue extends PrimitiveValue {
  static typeName = "String";
  constructor(data) {
    super(data);
    chars(data.length);
  }
  text() {
    return this.raw();
  }
  field(name) {
    return name.toLowerCase() === "length" ? new NumberValue(this.raw().length) : null;
  }
}

class NumberValue extends PrimitiveValue {
  static typeName = "Number";
}

class BooleanValue extends PrimitiveValue {
  static typeName = "Boolean";
}
var bool = (b) => new BooleanValue(b);

class TagValue extends TextValue {
  lower;
  constructor(tag) {
    super(tag.charAt(0) === "#" ? tag : "#" + tag);
    this.lower = this.data.toLowerCase();
  }
  matches(target) {
    if (!(target instanceof TextValue))
      return false;
    const raw = target.raw();
    const want = target instanceof TagValue ? target.lower : (raw.charAt(0) === "#" ? raw : "#" + raw).toLowerCase();
    return this.lower.startsWith(want) && (this.lower.length === want.length || this.lower.charAt(want.length) === "/");
  }
}

class UrlValue extends TextValue {
  display;
  static typeName = "URL";
  constructor(url, display) {
    super(url);
    this.display = display;
  }
  same(other) {
    return super.same(other) && strictEquals(this.display, other.display);
  }
}

class LinkValue extends TextValue {
  sourcePath;
  display;
  env;
  stripped;
  static typeName = "Link";
  constructor(path, sourcePath, display, env, stripped = false) {
    super(path);
    this.sourcePath = sourcePath;
    this.display = display;
    this.env = env;
    this.stripped = stripped;
  }
  static parse(text, sourcePath, env) {
    if (!text.startsWith("[[") || !text.endsWith("]]"))
      return null;
    let inner = text.slice(2, -2);
    let display = null;
    const bar = inner.lastIndexOf("|");
    if (bar !== -1) {
      display = new TextValue(inner.slice(bar + 1));
      inner = inner.slice(0, bar);
    }
    return new LinkValue(inner, sourcePath, display, env);
  }
  raw() {
    if (this.stripped)
      unsure("a link's text as written, which the server doesn't keep");
    return this.data;
  }
  isTruthy() {
    return true;
  }
  text() {
    return `[[${this.raw()}${this.display ? "|" + this.display.text() : ""}]]`;
  }
  same(other) {
    const link = other;
    if (this.sourcePath !== link.sourcePath || !this.writtenLike(link))
      return false;
    if (this.stripped || link.stripped)
      return unsure("a link's display text, which the server doesn't keep");
    return strictEquals(this.display, link.display);
  }
  writtenAs(text) {
    if (!this.stripped)
      return this.data === text;
    return this.data !== withoutSubpath(text) ? false : unsure("a link's text as written, which the server doesn't keep");
  }
  writtenLike(other) {
    if (!other.stripped)
      return this.writtenAs(other.data);
    if (!this.stripped)
      return other.writtenAs(this.data);
    return this.data !== other.data ? false : unsure("a link's text as written, which the server doesn't keep");
  }
  resolve() {
    if (!this.env.vault)
      return unsure("following a link without the vault");
    return resolveLinkpath(this.env.vault, withoutSubpath(this.data), this.sourcePath);
  }
  loose(other) {
    if (other instanceof LinkValue) {
      const mine = this.resolve();
      const theirs = other.resolve();
      return mine && theirs ? mine === theirs : this.writtenLike(other);
    }
    if (other instanceof TextValue) {
      const link = LinkValue.parse(other.raw(), "", this.env);
      if (link)
        return this.loose(link);
    }
    return other instanceof FileValue ? this.resolve() === other.file.path : false;
  }
}
function plainValue2(raw) {
  if (raw === null || raw === undefined)
    return NULL;
  if (typeof raw === "string")
    return new TextValue(raw);
  if (typeof raw === "number")
    return new NumberValue(raw);
  if (typeof raw === "boolean")
    return new BooleanValue(raw);
  if (Array.isArray(raw))
    return new ListValue(raw.slice());
  if (typeof raw === "object")
    return new ObjectValue({ ...raw });
  return unsure("a value of an unknown kind");
}
var plainTyper = (_key, raw) => plainValue2(raw);
function isUrlText(text) {
  if (!text || text.includes(" "))
    return false;
  let protocol;
  try {
    protocol = new URL(text).protocol;
  } catch {
    return false;
  }
  return protocol !== "javascript:" && protocol !== "vbscript:" && protocol !== "data:";
}
function frontmatterTyper(sourcePath, env) {
  const typer = (key, raw) => {
    if (typeof key === "string" && key.toLowerCase() === "tags") {
      if (Array.isArray(raw) && raw.every((t) => t === null || t === undefined || typeof t === "string")) {
        if (raw.some((t) => t === null || t === undefined))
          return obsidianThrows("a tags list with an empty item");
        return new TagListValue(raw);
      }
      if (typeof raw === "string")
        return new TagListValue([raw]);
    }
    if (typeof raw === "string") {
      reading(raw.length);
      const link = LinkValue.parse(raw, sourcePath, env);
      if (link)
        return link;
      if (isUrlText(raw))
        return new UrlValue(raw, null);
      const date = parseDateText(raw, env.offsetAt);
      if (date)
        return new DateValue(date.instant, date.time, env);
    }
    const value = plainValue2(raw);
    if (value instanceof ListValue || value instanceof ObjectValue)
      value.typer = typer;
    return value;
  };
  return typer;
}

class ListValue extends BValue {
  data;
  typer;
  unordered;
  static typeName = "List";
  constructor(data, typer = plainTyper, unordered = false) {
    super();
    this.data = data;
    this.typer = typer;
    this.unordered = unordered;
    if (data.length > MAX_SIZE)
      unsure("a list too long to build");
    charge(data.length);
  }
  ordered() {
    if (this.unordered)
      unsure("the order or length of a file's links or tags");
    return this;
  }
  length() {
    return this.ordered().data.length;
  }
  get(i) {
    const raw = this.data[i];
    if (raw === null || raw === undefined)
      return NULL;
    if (raw instanceof BValue)
      return raw;
    const typed = this.typer(i, raw);
    this.data[i] = typed;
    return typed;
  }
  includes(value) {
    charge(this.data.length);
    for (let i = 0;i < this.data.length; i++)
      if (looseEquals(value, this.get(i)))
        return true;
    return false;
  }
  isTruthy() {
    return this.data.length > 0;
  }
  text() {
    return this.join(", ");
  }
  join(separator) {
    const parts = [];
    let length = 0;
    charge(this.ordered().data.length);
    for (let i = 0;i < this.data.length; i++) {
      const raw = this.data[i];
      const part = typeof raw === "string" || typeof raw === "boolean" || typeof raw === "number" ? String(raw) : this.get(i).text();
      parts.push(part);
      length += part.length;
    }
    building(length + separator.length * Math.max(0, parts.length - 1));
    return parts.join(separator);
  }
  field(name) {
    return name.toLowerCase() === "length" ? new NumberValue(this.length()) : null;
  }
  same(other) {
    return this.compare(other, strictEquals);
  }
  loose(other) {
    if (other instanceof ListValue)
      return this.compare(other, looseEquals);
    return this.length() === 1 && looseEquals(this.get(0), other);
  }
  compare(other, equal) {
    const mine = this.ordered().data;
    const theirs = other.ordered().data;
    if (mine === theirs)
      return true;
    if (mine.length !== theirs.length)
      return false;
    charge(mine.length);
    for (let i = 0;i < mine.length; i++)
      if (mine[i] !== theirs[i] && !equal(this.get(i), other.get(i)))
        return false;
    return true;
  }
}

class TagListValue extends ListValue {
  constructor(tags, unordered = false) {
    super(tags.map((t) => new TagValue(t)), plainTyper, unordered);
  }
  includes(value) {
    charge(this.data.length);
    return this.data.some((t) => t.matches(value));
  }
}

class ObjectValue extends BValue {
  data;
  typer;
  static typeName = "Object";
  constructor(data, typer = plainTyper) {
    super();
    this.data = data;
    this.typer = typer;
  }
  keys() {
    const keys = Object.keys(this.data);
    charge(keys.length);
    return keys;
  }
  get(key) {
    if (!Object.hasOwn(this.data, key))
      return NULL;
    const raw = this.data[key];
    if (raw instanceof BValue)
      return raw;
    const typed = this.typer(key, raw);
    this.data[key] = typed;
    return typed;
  }
  getInsensitive(key) {
    if (Object.hasOwn(this.data, key))
      return this.get(key);
    const lower = key.toLowerCase();
    return this.get(this.keys().find((k) => k.toLowerCase() === lower) ?? key);
  }
  isTruthy() {
    return this.keys().length > 0;
  }
  text() {
    const texts = {};
    let length = 2;
    for (const key of this.keys()) {
      texts[key] = this.get(key).text();
      length += key.length + texts[key].length + 6;
    }
    building(length * 6);
    return JSON.stringify(texts);
  }
  field(name) {
    return this.getInsensitive(name);
  }
  same(other) {
    const theirs = other;
    const keys = this.keys();
    if (keys.length !== theirs.keys().length || !keys.every((k) => Object.hasOwn(theirs.data, k)))
      return false;
    return keys.every((k) => strictEquals(this.get(k), theirs.get(k)));
  }
}

class RegexValue extends BValue {
  regexp;
  shape;
  static typeName = "RegExp";
  constructor(regexp, shape) {
    super();
    this.regexp = regexp;
    this.shape = shape;
  }
  isTruthy() {
    return true;
  }
  text() {
    return this.regexp.toString();
  }
}

class DateValue extends BValue {
  instant;
  time;
  env;
  relative;
  static typeName = "Date";
  constructor(instant, time, env, relative = false) {
    super();
    this.instant = instant;
    this.time = time;
    this.env = env;
    this.relative = relative;
  }
  static fromWall(wall, time, env) {
    return new DateValue(toInstant(wall, env.offsetAt), time, env);
  }
  get wall() {
    return toWall(this.instant, this.env.offsetAt);
  }
  dateOnly() {
    return this.time ? DateValue.fromWall(Math.floor(this.wall / DAY2) * DAY2, false, this.env) : this;
  }
  isTruthy() {
    return true;
  }
  text() {
    if (this.relative)
      unsure("a relative date as text, in the device's language");
    return this.time ? `${printDate(this.wall)}T${printTime(this.wall)}` : printDate(this.wall);
  }
  same(other) {
    const date = other;
    return this.time === date.time && this.instant === date.instant;
  }
  loose(other) {
    let date = other;
    if (other instanceof TextValue) {
      const parsed = parseDateText(other.raw(), this.env.offsetAt);
      if (parsed)
        date = new DateValue(parsed.instant, parsed.time, this.env);
    }
    if (!(date instanceof DateValue))
      return false;
    if (!this.time || !date.time)
      return this.dateOnly().instant === date.dateOnly().instant;
    return this.instant === date.instant;
  }
  field(name) {
    const d = new Date(this.wall);
    switch (name.toLowerCase()) {
      case "year":
        return new NumberValue(d.getUTCFullYear());
      case "month":
        return new NumberValue(d.getUTCMonth() + 1);
      case "day":
        return new NumberValue(d.getUTCDate());
      case "hour":
        return new NumberValue(d.getUTCHours());
      case "minute":
        return new NumberValue(d.getUTCMinutes());
      case "second":
        return new NumberValue(d.getUTCSeconds());
      case "millisecond":
        return new NumberValue(d.getUTCMilliseconds());
      case "timestamp":
        return new NumberValue(this.instant);
    }
    return null;
  }
}

class DurationValue extends BValue {
  parts;
  env;
  static typeName = "Duration";
  constructor(parts, env) {
    super();
    this.parts = parts;
    this.env = env;
  }
  static fromMs(ms, env) {
    return new DurationValue({ years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, milliseconds: ms }, env);
  }
  addTo(date, sign) {
    const moved = addDuration2(date.instant, this.parts, sign, this.env.offsetAt);
    return new DateValue(moved.instant, date.time || moved.timed, this.env);
  }
  ms() {
    return addDuration2(this.env.now, this.parts, 1, this.env.offsetAt).instant - this.env.now;
  }
  isTruthy() {
    return Object.values(this.parts).some((n) => n !== 0);
  }
  text() {
    return unsure("a duration as text, in the device's language");
  }
  same(other) {
    const theirs = other.parts;
    return Object.keys(this.parts).every((k) => this.parts[k] === theirs[k]);
  }
  loose(other) {
    let duration = other;
    if (other instanceof TextValue) {
      const parsed = parseDurationValue(other.raw(), this.env);
      if (parsed)
        duration = parsed;
    }
    return duration instanceof DurationValue && this.ms() === duration.ms();
  }
  field(name) {
    const unit = name.toLowerCase();
    if (unit === "years" || unit === "months")
      return unsure("a duration in months or years");
    const start = this.env.now;
    const end = addDuration2(start, this.parts, 1, this.env.offsetAt).instant;
    const elapsed = end - start;
    const onTheWall = toWall(end, this.env.offsetAt) - toWall(start, this.env.offsetAt);
    switch (unit) {
      case "weeks":
        return new NumberValue(onTheWall / (7 * DAY2));
      case "days":
        return new NumberValue(onTheWall / DAY2);
      case "hours":
        return new NumberValue(elapsed / 3600000);
      case "minutes":
        return new NumberValue(elapsed / 60000);
      case "seconds":
        return new NumberValue(elapsed / 1000);
      case "milliseconds":
        return new NumberValue(elapsed);
    }
    return null;
  }
}
function parseDurationValue(text, env) {
  const parts = parseDuration(text);
  return parts ? new DurationValue(parts, env) : null;
}

class FileValue extends BValue {
  file;
  env;
  static typeName = "File";
  links;
  embeds;
  tags;
  props;
  constructor(file, env) {
    super();
    this.file = file;
    this.env = env;
  }
  ext() {
    const name = lastPart2(this.file.path);
    const dot = name.lastIndexOf(".");
    return dot <= 0 || dot === name.length - 1 ? "" : name.slice(dot + 1).toLowerCase();
  }
  isNote() {
    return this.ext() === "md";
  }
  facts() {
    if (this.file.unread)
      unsure("a note whose properties the server couldn't read");
    return this.file.facts;
  }
  linkFacts() {
    if (this.ext() === "canvas")
      unsure("a canvas's links");
    if (!this.isNote())
      return null;
    const facts = this.facts();
    let alike = LINKS_ALIKE.get(this.file);
    if (alike === undefined) {
      const text = this.file.text ?? unsure("a note's links without its text");
      charge(TEXT_READ);
      alike = linksAsObsidian(text(), facts.properties);
      LINKS_ALIKE.set(this.file, alike);
    }
    if (!alike)
      unsure("a note whose links Obsidian reads differently");
    return facts;
  }
  getLinks() {
    if (this.links)
      return this.links;
    const facts = this.linkFacts();
    const targets = facts ? [...facts.links, ...facts.embeds] : [];
    this.links = new ListValue(targets.map((t) => new LinkValue(t, this.file.path, null, this.env, true)), plainTyper, true);
    return this.links;
  }
  getEmbeds() {
    if (this.embeds)
      return this.embeds;
    const facts = this.linkFacts();
    this.embeds = new ListValue((facts?.embeds ?? []).map((t) => new LinkValue(t, this.file.path, null, this.env, true)), plainTyper, true);
    return this.embeds;
  }
  getTags() {
    if (this.tags)
      return this.tags;
    const facts = this.isNote() ? this.facts() : null;
    this.tags = new TagListValue((facts?.tags ?? []).map((t) => "#" + t), true);
    return this.tags;
  }
  getProps() {
    if (this.props)
      return this.props;
    const properties = this.isNote() ? this.facts().properties : {};
    this.props = new ObjectValue({ ...properties }, frontmatterTyper(this.file.path, this.env));
    return this.props;
  }
  isTruthy() {
    return true;
  }
  text() {
    return this.file.path;
  }
  same(other) {
    return other.file.path === this.file.path;
  }
  loose(other) {
    if (other instanceof LinkValue)
      return other.writtenAs(this.file.path);
    return other instanceof TextValue && this.file.path === other.raw();
  }
  field(name) {
    const path = this.file.path;
    const name_ = lastPart2(path);
    const ext = this.ext();
    const dot = name_.lastIndexOf(".");
    const basename = dot <= 0 || dot === name_.length - 1 ? name_ : name_.slice(0, dot);
    switch (name.toLowerCase()) {
      case "file":
        return this;
      case "name":
        return new TextValue(ext === "md" ? basename : name_);
      case "basename":
        return new TextValue(basename);
      case "fullname":
        return new TextValue(name_);
      case "path":
        return new TextValue(path);
      case "folder":
        return new TextValue(path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "/");
      case "ext":
        return new TextValue(ext);
      case "size":
        return this.file.size === undefined ? unsure("a file's size") : new NumberValue(this.file.size);
      case "mtime":
        return this.file.mtime === undefined ? unsure("a file's modified time") : new DateValue(this.file.mtime, true, this.env);
      case "ctime":
        return unsure("file.ctime");
      case "backlinks":
        return unsure("file.backlinks");
      case "links":
        return this.getLinks();
      case "embeds":
        return this.getEmbeds();
      case "tags":
        return this.getTags();
      case "properties":
        return this.getProps();
    }
    return null;
  }
}
var lastPart2 = (path) => path.slice(path.lastIndexOf("/") + 1);
var LINKS_ALIKE = new WeakMap;
var TEXT_READ = 5000;
function strictEquals(a, b) {
  if (a === b)
    return true;
  return !!a && !!b && a.constructor === b.constructor && a.same(b);
}
function looseEquals(a, b) {
  if (a === b)
    return true;
  if (a.constructor === b.constructor && a.same(b))
    return true;
  return a.loose(b) || b.loose(a);
}

// ../packages/filters/src/bases/functions.ts
var is = (...classes) => (v) => classes.some((c) => v instanceof c);
var ANY = () => true;
var VALUE = (v) => !(v instanceof NullValue) && !(v instanceof ErrorValue);
var one = (...types) => ({ types });
var optional2 = (...types) => ({ types, optional: true });
var many = (...types) => ({ types, variadic: true });
var TEXT = is(TextValue);
var NUMBER = is(NumberValue);
var LIST = is(ListValue);
var str = (v) => v.raw();
var num = (v) => v.data;
function isUrl(text) {
  if (!text)
    return false;
  let protocol;
  try {
    protocol = new URL(text).protocol;
  } catch {
    return false;
  }
  return protocol !== "javascript:" && protocol !== "vbscript:" && protocol !== "data:";
}
var vaultOf = (env) => env.vault ?? unsure("a function that needs the vault");
function fileAt(env, path) {
  const file = path === null ? null : vaultOf(env).file(path);
  return file ? new FileValue(file, env) : NULL;
}
function occurrences(text, part) {
  reading(text.length);
  let count = 0;
  for (let at = text.indexOf(part);at !== -1; at = text.indexOf(part, at + part.length))
    count++;
  return count;
}
var GLOBALS = new Map;
var METHODS = new Map;
var global2 = (name, fn) => GLOBALS.set(name.toLowerCase(), fn);
var method2 = (type, name, fn) => {
  const methods = METHODS.get(type) ?? new Map;
  methods.set(name.toLowerCase(), fn);
  METHODS.set(type, methods);
};
function findMethod(value, name) {
  const lower = name.toLowerCase();
  for (let type = value.constructor;type && type !== Object; type = Object.getPrototypeOf(type)) {
    const fn = METHODS.get(type)?.get(lower);
    if (fn)
      return fn;
    if (type === BValue)
      break;
  }
  return null;
}
global2("now", { params: [], apply: (env) => new DateValue(env.now, true, env) });
global2("today", { params: [], apply: (env) => new DateValue(env.now, true, env).dateOnly() });
global2("date", {
  params: [one(is(TextValue, DateValue))],
  apply: (env, [input]) => {
    if (input instanceof DateValue)
      return input;
    const text = str(input);
    const parsed = parseDateText(text, env.offsetAt);
    if (parsed)
      return new DateValue(parsed.instant, parsed.time, env);
    const digits = /^(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?$/.exec(text);
    if (!digits || digits[4] === undefined !== (digits[5] === undefined))
      return NULL;
    const year = +digits[1] < 100 ? +digits[1] + 1900 : +digits[1];
    const timed = digits[4] !== undefined;
    return DateValue.fromWall(wallOf(year, +digits[2] - 1, +digits[3], timed ? +digits[4] : 0, timed ? +digits[5] : 0), timed, env);
  }
});
global2("if", {
  params: [one(is(BooleanValue)), one(ANY), optional2(ANY)],
  apply: (_env, [condition, yes, no]) => condition.data ? yes : no ?? NULL
});
global2("random", { params: [], apply: () => unsure("random()") });
global2("min", { params: [many(NUMBER)], apply: (_env, args) => args.length ? new NumberValue(Math.min(...args.map(num))) : unsure("min() of nothing") });
global2("max", { params: [many(NUMBER)], apply: (_env, args) => args.length ? new NumberValue(Math.max(...args.map(num))) : unsure("max() of nothing") });
global2("list", { params: [one(VALUE)], apply: (_env, [self]) => self instanceof ListValue ? self : new ListValue([self]) });
global2("link", {
  params: [one(is(TextValue, FileValue)), optional2(ANY)],
  apply: (env, [self, display]) => {
    if (self instanceof UrlValue || self instanceof TextValue && isUrl(str(self)))
      return new UrlValue(str(self), display);
    if (self instanceof FileValue)
      return new LinkValue(self.file.path, "", display, env);
    return LinkValue.parse(str(self), "", env) ?? new LinkValue(str(self), "", display, env);
  }
});
global2("number", {
  params: [one(VALUE)],
  apply: (_env, [input]) => {
    if (input instanceof NumberValue)
      return input;
    if (input instanceof TextValue) {
      const n = parseFloat(str(input));
      if (Number.isNaN(n))
        obsidianThrows(`Unable to parse "${str(input)}" as a number.`);
      return new NumberValue(n);
    }
    if (input instanceof BooleanValue)
      return new NumberValue(input.data ? 1 : 0);
    if (input instanceof DateValue)
      return new NumberValue(input.instant);
    return obsidianThrows("Unable to convert this value to a number.");
  }
});
global2("duration", { params: [one(TEXT)], apply: (env, [input]) => parseDurationValue(str(input), env) ?? NULL });
global2("image", { params: [one(is(TextValue, FileValue))], apply: () => unsure("image(), which only changes what a view shows") });
global2("icon", { params: [one(TEXT)], apply: () => unsure("icon(), which only changes what a view shows") });
global2("html", { params: [one(TEXT)], apply: () => unsure("html(), which only changes what a view shows") });
global2("file", {
  params: [one(is(TextValue, FileValue))],
  apply: (env, [input]) => {
    if (input instanceof FileValue)
      return input;
    if (input instanceof LinkValue)
      return fileAt(env, input.resolve());
    return fileAt(env, resolveLinkpath(vaultOf(env), withoutSubpath(str(input)), ""));
  }
});
var ESCAPED = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
global2("escapeHTML", {
  params: [one(TEXT)],
  apply: (_env, [input]) => {
    const text = str(input);
    reading(text.length);
    let length = 0;
    for (const c of text)
      length += ESCAPED[c]?.length ?? c.length;
    building(length);
    return new TextValue(text.replace(/[&<>"]/g, (c) => ESCAPED[c]));
  }
});
method2(BValue, "toString", { params: [one(ANY)], apply: (_env, [self]) => new TextValue(self.text()) });
method2(BValue, "isTruthy", { params: [one(ANY)], apply: (_env, [self]) => bool(self.isTruthy()) });
method2(BValue, "isType", {
  params: [one(ANY), one(TEXT)],
  apply: (_env, [self, type]) => {
    const wanted = str(type).toLowerCase();
    for (let c = self.constructor;; c = Object.getPrototypeOf(c)) {
      if (c.typeName.toLowerCase() === wanted)
        return bool(true);
      if (c === BValue)
        return bool(false);
    }
  }
});
method2(NullValue, "isEmpty", { params: [one(ANY)], apply: () => bool(true) });
var textOp = (fn, ...more) => ({
  params: [one(TEXT), ...more],
  apply: (_env, [self, ...args]) => {
    reading(str(self).length);
    return fn(str(self), ...args);
  }
});
method2(TextValue, "startsWith", textOp((t, q) => bool(t.startsWith(str(q))), one(TEXT)));
method2(TextValue, "endsWith", textOp((t, q) => bool(t.endsWith(str(q))), one(TEXT)));
method2(TextValue, "trim", { params: [one(TEXT)], apply: (_env, [self]) => str(self).trim() === str(self) ? self : new TextValue(str(self).trim()) });
method2(TextValue, "title", textOp((t) => {
  charge(occurrences(t, " ") + 1);
  return new TextValue(t.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" "));
}));
method2(TextValue, "isEmpty", textOp((t) => bool(t.length === 0)));
method2(TextValue, "replace", {
  params: [one(TEXT), one(is(TextValue, RegexValue)), one(TEXT)],
  apply: (_env, [self, pattern, replacement]) => {
    const text = str(self);
    const by = str(replacement);
    if (pattern instanceof RegexValue) {
      const regex = pattern.regexp;
      if (regex.sticky && !regex.global)
        unsure("replace() with the y flag");
      const run = regexSafety(pattern, text);
      const matches = regex.global ? text.length + 1 : 1;
      building(text.length + matches * by.length * (by.includes("$") ? text.length + 1 : 1));
      return new TextValue(text.replace(run, by));
    }
    const what = str(pattern);
    if (what === "")
      return self;
    const count = occurrences(text, what);
    charge(count + 1);
    building(text.length + count * (by.length - what.length));
    return new TextValue(text.split(what).join(by));
  }
});
method2(TextValue, "reverse", textOp((t) => {
  charge(t.length);
  return new TextValue(t.split("").reverse().join(""));
}));
method2(TextValue, "lower", textOp((t) => new TextValue(t.toLowerCase())));
method2(TextValue, "split", {
  params: [one(TEXT), one(is(TextValue, RegexValue)), optional2(NUMBER)],
  apply: (_env, [self, separator, n]) => {
    const text = str(self);
    if (separator instanceof RegexValue) {
      const by = regexSafety(separator, text);
      return new ListValue(n ? text.split(by, num(n)) : text.split(by));
    }
    const by = str(separator);
    building(by === "" ? text.length : occurrences(text, by) + 1);
    return new ListValue(n ? text.split(by, num(n)) : text.split(by));
  }
});
method2(TextValue, "contains", textOp((t, v) => bool(str(v) !== "" && t.toLowerCase().includes(str(v).toLowerCase())), one(TEXT)));
method2(TextValue, "containsAny", textOp((t, ...v) => {
  reading(t.length * v.length);
  return bool(v.some((x) => t.toLowerCase().includes(str(x).toLowerCase())));
}, many(TEXT)));
method2(TextValue, "containsAll", textOp((t, ...v) => {
  reading(t.length * v.length);
  return bool(v.every((x) => t.toLowerCase().includes(str(x).toLowerCase())));
}, many(TEXT)));
method2(TextValue, "slice", textOp((t, start, end) => new TextValue(t.slice(num(start), end ? num(end) : undefined)), one(NUMBER), optional2(NUMBER)));
method2(TextValue, "repeat", textOp((t, count) => {
  const times = Math.trunc(num(count));
  if (times < 0 || times === Infinity)
    obsidianThrows(`Invalid count value: ${num(count)}`);
  building(t.length * times);
  return new TextValue(t.repeat(num(count)));
}, one(NUMBER)));
var numberOp = (fn) => ({ params: [one(NUMBER)], apply: (_env, [self]) => new NumberValue(fn(num(self))) });
method2(NumberValue, "round", {
  params: [one(NUMBER), optional2(NUMBER)],
  apply: (_env, [self, digits]) => {
    if (digits && num(digits) > 0) {
      const scale = Math.pow(10, num(digits));
      return new NumberValue(Math.round(num(self) * scale) / scale);
    }
    return new NumberValue(Math.round(num(self)));
  }
});
method2(NumberValue, "ceil", numberOp(Math.ceil));
method2(NumberValue, "floor", numberOp(Math.floor));
method2(NumberValue, "abs", numberOp(Math.abs));
method2(NumberValue, "toFixed", {
  params: [one(NUMBER), one(NUMBER)],
  apply: (_env, [self, precision]) => {
    try {
      return new TextValue(num(self).toFixed(num(precision)));
    } catch (e) {
      if (e instanceof RangeError)
        obsidianThrows(e.message);
      throw e;
    }
  }
});
method2(NumberValue, "isEmpty", { params: [one(NUMBER)], apply: () => bool(false) });
function numbersOf(list) {
  charge(list.ordered().data.length);
  return list.data.flatMap((item) => typeof item === "number" ? [item] : item instanceof NumberValue ? [item.data] : []);
}
function datesOf(list, env) {
  const out = [];
  charge(list.ordered().data.length);
  for (const item of list.data) {
    const text = typeof item === "string" ? item : item instanceof TextValue ? item.raw() : null;
    const parsed = text !== null ? parseDateText(text, env.offsetAt) : null;
    if (parsed)
      out.push(parsed.instant);
    else if (item instanceof DateValue)
      out.push(item.instant);
  }
  return out;
}
var listOp = (fn, ...more) => ({
  params: [one(LIST), ...more],
  apply: (env, [self, ...args]) => fn(self, env, ...args)
});
var numbersOr = (list, fn) => {
  const ns = numbersOf(list);
  return ns.length ? new NumberValue(fn(ns)) : NULL;
};
var sumOf = (ns) => ns.reduce((a, b) => a + b, 0);
var sortCost = (n) => n * Math.ceil(Math.log2(n + 1));
method2(ListValue, "isEmpty", listOp((l) => bool(l.data.length === 0)));
method2(ListValue, "earliest", listOp((l, env) => {
  const ds = datesOf(l, env);
  return ds.length ? new DateValue(Math.min(...ds), true, env) : NULL;
}));
method2(ListValue, "latest", listOp((l, env) => {
  const ds = datesOf(l, env);
  return ds.length ? new DateValue(Math.max(...ds), true, env) : NULL;
}));
method2(ListValue, "median", listOp((l) => numbersOr(l, (ns) => {
  charge(sortCost(ns.length));
  ns.sort((a, b) => a - b);
  const mid = ns.length / 2;
  return ns.length % 2 === 0 ? (ns[mid] + ns[mid - 1]) / 2 : ns[(ns.length - 1) / 2];
})));
method2(ListValue, "mean", listOp((l) => numbersOr(l, (ns) => sumOf(ns) / l.length())));
method2(ListValue, "max", listOp((l) => numbersOr(l, (ns) => Math.max(...ns))));
method2(ListValue, "min", listOp((l) => numbersOr(l, (ns) => Math.min(...ns))));
method2(ListValue, "sum", listOp((l) => numbersOr(l, sumOf)));
method2(ListValue, "stddev", listOp((l) => numbersOr(l, (ns) => {
  const mean = sumOf(ns) / ns.length;
  return Math.sqrt(sumOf(ns.map((n) => (n - mean) ** 2)) / ns.length);
})));
method2(ListValue, "join", listOp((l, _env, separator) => new TextValue(l.join(str(separator))), one(TEXT)));
method2(ListValue, "reverse", listOp((l) => new ListValue(l.ordered().data.slice().reverse())));
method2(ListValue, "flat", listOp((l) => {
  const out = [];
  const visit = (items) => {
    charge(items.length);
    for (const item of items) {
      if (item instanceof ListValue)
        visit(item.ordered().data);
      else if (Array.isArray(item))
        visit(item);
      else
        out.push(item);
    }
  };
  visit(l.ordered().data);
  return new ListValue(out);
}));
method2(ListValue, "unique", listOp((l) => {
  const groups = {};
  charge(l.length());
  for (let i = 0;i < l.length(); i++) {
    const item = l.get(i);
    const key = item.text();
    if (!Object.hasOwn(groups, key))
      groups[key] = [item];
    else {
      charge(groups[key].length);
      if (!groups[key].some((seen) => strictEquals(item, seen)))
        groups[key].push(item);
    }
  }
  return new ListValue(Object.values(groups).flat());
}));
method2(ListValue, "contains", listOp((l, _env, value) => bool(l.includes(value)), one(ANY)));
method2(ListValue, "containsAny", listOp((l, _env, ...values) => {
  const [only] = values;
  if (values.length === 1 && only instanceof ListValue) {
    for (let i = 0;i < only.data.length; i++)
      if (l.includes(only.get(i)))
        return bool(true);
    return bool(false);
  }
  return bool(values.some((v) => l.includes(v)));
}, many(ANY)));
method2(ListValue, "containsAll", listOp((l, _env, ...values) => {
  const [only] = values;
  if (values.length === 1 && only instanceof ListValue) {
    for (let i = 0;i < only.data.length; i++)
      if (!l.includes(only.get(i)))
        return bool(false);
    return bool(true);
  }
  return bool(values.every((v) => l.includes(v)));
}, many(ANY)));
method2(ListValue, "slice", listOp((l, _env, start, end) => new ListValue(l.ordered().data.slice(num(start), end ? num(end) : undefined)), one(NUMBER), optional2(NUMBER)));
method2(ListValue, "sort", listOp((l) => {
  const data = l.ordered().data.slice();
  const key = (item) => item instanceof NumberValue || item instanceof BooleanValue || item instanceof TextValue ? item.raw() : item instanceof BValue ? item.text() : item;
  if (!data.every((item) => typeof key(item) === "number"))
    unsure("sorting other than numbers");
  charge(sortCost(data.length));
  data.sort((a, b) => key(a) - key(b));
  return new ListValue(data);
}));
method2(ListValue, "map", listOp((l) => l, one(ANY)));
method2(ListValue, "filter", listOp((l) => l, one(is(BooleanValue))));
method2(ListValue, "reduce", listOp((l) => l, one(ANY), one(ANY)));
method2(ObjectValue, "isEmpty", { params: [one(is(ObjectValue))], apply: (_env, [self]) => bool(!self.isTruthy()) });
method2(ObjectValue, "keys", { params: [one(is(ObjectValue))], apply: (_env, [self]) => new ListValue(self.keys()) });
method2(ObjectValue, "values", { params: [one(is(ObjectValue))], apply: (_env, [self]) => new ListValue(Object.values(self.data)) });
method2(ObjectValue, "map", { params: [one(is(ObjectValue)), one(ANY)], apply: (_env, [self]) => new ListValue(Object.values(self.data)) });
method2(ObjectValue, "filter", { params: [one(is(ObjectValue)), one(is(BooleanValue))], apply: (_env, [self]) => self });
method2(RegexValue, "matches", {
  params: [one(is(RegexValue)), one(TEXT)],
  apply: (_env, [self, value]) => {
    const regex = self;
    if (regex.regexp.global || regex.regexp.sticky)
      unsure("matches() with the g or y flag");
    return bool(regexSafety(regex, str(value)).test(str(value)));
  }
});
var dateOp = (fn, ...more) => ({
  params: [one(is(DateValue)), ...more],
  apply: (env, [self, ...args]) => fn(self, env, ...args)
});
method2(DateValue, "format", dateOp((d, env, format) => {
  building(str(format).length * 17);
  return new TextValue(formatDate(str(format), d.wall, d.instant, env.offsetAt(d.instant)));
}, one(TEXT)));
method2(DateValue, "date", dateOp((d) => d.dateOnly()));
method2(DateValue, "time", dateOp((d) => new TextValue(printTime(d.wall))));
method2(DateValue, "relative", dateOp((d, env) => new DateValue(d.instant, d.time, env, true)));
method2(DateValue, "isEmpty", dateOp(() => bool(false)));
var fileOp = (fn, ...more) => ({
  params: [one(is(FileValue)), ...more],
  apply: (env, [self, ...args]) => fn(self, env, ...args)
});
method2(FileValue, "asLink", fileOp((f, env, display) => new LinkValue(f.file.path, "", display, env), optional2(ANY)));
method2(FileValue, "hasLink", fileOp((f, env, dest) => {
  let target;
  let written;
  if (dest instanceof FileValue) {
    target = dest.file.path;
    written = target;
  } else if (dest instanceof LinkValue) {
    target = dest.resolve();
    written = target ?? dest.raw();
  } else {
    target = resolveLinkpath(vaultOf(env), withoutSubpath(str(dest)), "");
    written = str(dest);
  }
  const links = f.getLinks();
  charge(links.data.length);
  for (const link of links.data) {
    if (target ? link.resolve() === target : link.writtenAs(written))
      return bool(true);
  }
  return bool(false);
}, one(is(FileValue, LinkValue, TextValue))));
method2(FileValue, "inFolder", fileOp((f, _env, folder) => {
  const wanted = obsidianFolder(str(folder));
  return bool(wanted === "/" || f.file.path.startsWith(wanted + "/"));
}, one(TEXT)));
method2(FileValue, "hasTag", fileOp((f, _env, ...tags) => {
  const wanted = tags.map((t) => new TagValue(str(t)));
  const have = f.getTags();
  charge(have.data.length * wanted.length);
  return bool(have.data.some((t) => wanted.some((w) => t.matches(w))));
}, many(TEXT)));
method2(FileValue, "hasProperty", fileOp((f, _env, property) => bool(f.getProps().keys().includes(str(property))), one(TEXT)));
method2(LinkValue, "linksTo", {
  params: [one(is(LinkValue)), one(is(FileValue))],
  apply: (env, [self, file]) => bool(resolveLinkpath(vaultOf(env), self.raw(), "") === file.file.path)
});
method2(LinkValue, "asFile", { params: [one(is(LinkValue))], apply: (env, [self]) => fileAt(env, self.resolve()) });
method2(TagValue, "matches", { params: [one(is(TagValue)), one(TEXT)], apply: (_env, [self, tag]) => bool(self.matches(tag)) });
function obsidianFolder(text) {
  const trimmed = text.replace(/[\\/]+/g, "/").replace(/^\/+|\/+$/g, "") || "/";
  return trimmed.replace(/\u00A0|\u202F/g, " ").normalize("NFC");
}

// ../packages/filters/src/bases/evaluate.ts
var RUNNING = /* @__PURE__ */ Symbol("running");

class Entry {
  file;
  ctx;
  note;
  implicit;
  formulaValues = new Map;
  constructor(file, ctx) {
    this.file = file;
    this.ctx = ctx;
    this.implicit = new FileValue(file, ctx.env);
    this.note = this.implicit.ext() === "md" ? new ObjectValue({ ...file.facts.properties }, frontmatterTyper(file.path, ctx.env)) : new ObjectValue({});
  }
  identifier(name) {
    switch (name.toLowerCase()) {
      case "this":
        return this.ctx.thisValue();
      case "note":
        return this.properties();
      case "file":
        return this.implicit;
      case "formula":
        return new FormulasValue(this);
    }
    return this.properties().getInsensitive(name);
  }
  properties() {
    if (this.file.unread && this.implicit.ext() === "md")
      unsure("a note whose properties the server couldn't read");
    return this.note;
  }
  formula(name) {
    const formulas = this.ctx.context.formulas ?? unsure(`formula.${name} without its base`);
    const key = Object.hasOwn(formulas, name) ? name : Object.keys(formulas).find((k) => k.toLowerCase() === name.toLowerCase()) ?? name;
    const known = this.formulaValues.get(key);
    if (known === RUNNING)
      obsidianThrows(`the formula "${key}" refers to itself`);
    if (known)
      return known;
    if (!Object.hasOwn(formulas, key))
      return null;
    const parsed = this.ctx.formula(key);
    this.formulaValues.set(key, RUNNING);
    let value;
    try {
      value = parsed === "empty" ? NULL : evaluateBases(parsed, this, this.ctx);
    } catch (e) {
      if (!(e instanceof BasesError)) {
        this.formulaValues.delete(key);
        throw e;
      }
      value = new ErrorValue(e.message);
    }
    this.formulaValues.set(key, value);
    return value;
  }
}

class FormulasValue extends BValue {
  entry;
  static typeName = "Formulas";
  constructor(entry) {
    super();
    this.entry = entry;
  }
  isTruthy() {
    return true;
  }
  text() {
    return `Formulas${JSON.stringify(Object.keys(this.entry.ctx.context.formulas ?? unsure("formulas without their base")))}`;
  }
  field(name) {
    const value = this.entry.formula(name);
    if (value instanceof ErrorValue)
      obsidianThrows(value.message);
    return value;
  }
}

class ThisFileValue extends FileValue {
  entry;
  static typeName = "ThisFile";
  constructor(entry) {
    super(entry.file, entry.ctx.env);
    this.entry = entry;
  }
  field(name) {
    return this.entry.identifier(name);
  }
}
var PARSED = new WeakMap;

class Evaluation {
  context;
  env;
  thisEntry = null;
  constructor(context) {
    this.context = context;
    this.env = context;
  }
  thisValue() {
    if (!this.context.thisFile)
      return unsure('"this" without the file the view is about');
    this.thisEntry ??= new Entry(this.context.thisFile, this);
    return new ThisFileValue(this.thisEntry);
  }
  formula(key) {
    const formulas = this.context.formulas;
    if (!Object.values(formulas).every((t) => typeof t === "string"))
      return unsure("a base whose formulas are not all text");
    let cache = PARSED.get(formulas);
    if (!cache)
      PARSED.set(formulas, cache = new Map);
    let parsed = cache.get(key);
    if (!parsed) {
      const text = formulas[key];
      try {
        parsed = text.trim() === "" ? "empty" : parseBases(text);
      } catch (e) {
        if (!(e instanceof FilterSyntaxError))
          throw e;
        parsed = e;
      }
      cache.set(key, parsed);
    }
    if (parsed instanceof FilterSyntaxError)
      return unsure(`the formula "${key}", which the server can't parse`);
    return parsed;
  }
}
function evaluateBases(e, scope, ev) {
  charge(1);
  const value = (x) => evaluateBases(x, scope, ev);
  switch (e.k) {
    case "lit":
      return plainValue2(e.v);
    case "regex":
      reading(e.pattern.length);
      return new RegexValue(new RegExp(e.pattern, e.flags), patternShape(e.pattern, e.flags));
    case "list":
      return new ListValue(e.items.map(value));
    case "ident":
      return scope.identifier(e.name);
    case "member": {
      const target = value(e.target);
      if (target === NULL)
        return NULL;
      return target.field(e.name) ?? obsidianThrows(`no field "${e.name}" on a ${target.constructor.typeName}`);
    }
    case "index":
      return index(value(e.target), () => value(e.index));
    case "call":
      return call2(e, scope, ev);
    case "not": {
      const v = value(e.e);
      return v === NULL ? NULL : bool(!v.isTruthy());
    }
    case "neg": {
      const v = value(e.e);
      if (v === NULL)
        return NULL;
      return v instanceof NumberValue ? new NumberValue(-v.data) : obsidianThrows("only a number can be negated");
    }
    case "bin":
      return binary2(e.op, () => value(e.a), () => value(e.b), ev.env);
  }
}
function index(target, indexValue) {
  if (target === NULL)
    return NULL;
  const i = indexValue();
  if (i === NULL)
    return NULL;
  if (target instanceof ListValue) {
    if (!(i instanceof NumberValue))
      obsidianThrows("a list index must be a number");
    return target.ordered().get(i.data < 0 ? i.data + target.length() : i.data);
  }
  if (target instanceof ObjectValue) {
    if (!(i instanceof TextValue))
      obsidianThrows("an object key must be text");
    return target.getInsensitive(i.raw());
  }
  if (target instanceof TextValue) {
    if (!(i instanceof NumberValue))
      obsidianThrows("a text index must be a number");
    return new TextValue(target.raw().charAt(i.data));
  }
  if (i instanceof TextValue)
    return target.field(i.text()) ?? obsidianThrows(`no field "${i.text()}"`);
  return obsidianThrows("nothing to index");
}

class StepScope {
  outer;
  names;
  constructor(outer, names) {
    this.outer = outer;
    this.names = names;
  }
  identifier(name) {
    return Object.hasOwn(this.names, name) ? this.names[name] : this.outer.identifier(name);
  }
}
var MEMBERSHIP = new Set(["isempty", "contains", "containsany", "containsall", "istruthy", "istype"]);
function call2(e, scope, ev) {
  const value = (x, s = scope) => evaluateBases(x, s, ev);
  if (e.name === "if") {
    const all = e.subject ? [e.subject, ...e.args] : e.args;
    if (all.length < 2 || all.length > 3)
      obsidianThrows("if() takes two or three arguments");
    return value(all[0]).isTruthy() ? value(all[1]) : all.length === 3 ? value(all[2]) : NULL;
  }
  let subject = null;
  let fn;
  if (e.subject) {
    subject = value(e.subject);
    fn = findMethod(subject, e.name);
    if (!fn && subject === NULL)
      return NULL;
  } else
    fn = GLOBALS.get(e.name.toLowerCase()) ?? null;
  if (subject instanceof ListValue && !MEMBERSHIP.has(e.name.toLowerCase()))
    subject.ordered();
  if (subject instanceof ListValue && (e.name === "map" || e.name === "filter" || e.name === "reduce"))
    return listStep(e.name, subject, e.args, scope, ev);
  if (subject instanceof ObjectValue && (e.name === "map" || e.name === "filter"))
    return objectStep(e.name, subject, e.args, scope, ev);
  if (!fn)
    return unsure(`${e.name}()`);
  return callFunction(fn, e.name, subject, e.args, (x) => value(x), ev.env);
}
var STEP = 2;
function listStep(name, list, args, scope, ev) {
  const expected = name === "reduce" ? 2 : 1;
  if (args.length !== expected)
    obsidianThrows(`${name}() takes ${expected} argument${expected > 1 ? "s" : ""}`);
  if (name === "reduce") {
    let acc = evaluateBases(args[1], scope, ev);
    for (let i = 0;i < list.length(); i++) {
      charge(STEP);
      acc = evaluateBases(args[0], new StepScope(scope, { index: new NumberValue(i), value: list.get(i), acc }), ev);
    }
    return acc;
  }
  const out = [];
  for (let i = 0;i < list.length(); i++) {
    charge(STEP);
    const item = list.get(i);
    const result = evaluateBases(args[0], new StepScope(scope, { index: new NumberValue(i), value: item }), ev);
    if (name === "map")
      out.push(result);
    else if (result.isTruthy())
      out.push(item);
  }
  return new ListValue(out);
}
function objectStep(name, object, args, scope, ev) {
  if (args.length !== 1)
    obsidianThrows(`${name}() takes 1 argument`);
  const kept = {};
  const mapped = [];
  for (const key of object.keys()) {
    charge(STEP);
    const item = object.get(key);
    const result = evaluateBases(args[0], new StepScope(scope, { key: new TextValue(key), value: item }), ev);
    if (name === "map")
      mapped.push(result);
    else if (result.isTruthy())
      kept[key] = item;
  }
  return name === "map" ? new ListValue(mapped) : new ObjectValue(kept);
}
function callFunction(fn, name, subject, args, value, env) {
  const params = fn.params;
  charge(args.length + 1);
  const bound = [];
  let at = 0;
  const bind = (v) => {
    if (at === params.length) {
      if (!params[params.length - 1]?.variadic)
        obsidianThrows(`too many arguments to ${name}()`);
      at--;
    }
    const param = params[at];
    if (param.optional && v === NULL)
      bound.push(null);
    else if (param.types.some((accepts) => accepts(v)))
      bound.push(v);
    else if (v === NULL)
      return false;
    else
      obsidianThrows(`${name}() can't take a ${v.constructor.typeName} there`);
    at++;
    return true;
  };
  if (subject && !bind(subject))
    return NULL;
  for (const arg of args)
    if (!bind(value(arg)))
      return NULL;
  for (let i = at;i < params.length; i++)
    if (!params[i].optional && !params[i].variadic)
      obsidianThrows(`not enough arguments to ${name}()`);
  return fn.apply(env, bound);
}
function binary2(op, left, right, env) {
  if (op === "&&")
    return bool(left().isTruthy() && right().isTruthy());
  if (op === "||")
    return bool(left().isTruthy() || right().isTruthy());
  const a = left();
  const b = right();
  if (op === "==" || op === "!=")
    return bool(looseEquals(a, b) === (op === "=="));
  if (op === "<" || op === ">" || op === "<=" || op === ">=")
    return compare2(op, a, b, env);
  return arithmetic(op, a, b, env);
}
function compare2(op, a, b, env) {
  if (a === NULL || b === NULL)
    return NULL;
  let right = b;
  let x;
  if (a instanceof DateValue) {
    x = a.instant;
    if (b instanceof TextValue) {
      const parsed = parseDateText(b.raw(), env.offsetAt);
      if (parsed)
        right = new DateValue(parsed.instant, parsed.time, env);
    }
  } else if (a instanceof DurationValue) {
    x = a.ms();
    if (b instanceof TextValue)
      right = parseDurationValue(b.raw(), env) ?? b;
  } else
    x = a instanceof NumberValue ? a.data : a.text();
  const y = right instanceof DateValue ? right.instant : right instanceof DurationValue ? right.ms() : right instanceof NumberValue ? right.data : right.text();
  return bool(op === "<" ? x < y : op === ">" ? x > y : op === "<=" ? x <= y : x >= y);
}
function arithmetic(op, a, b, env) {
  if (a instanceof NumberValue && b instanceof NumberValue) {
    switch (op) {
      case "+":
        return new NumberValue(a.data + b.data);
      case "-":
        return new NumberValue(a.data - b.data);
      case "*":
        return new NumberValue(a.data * b.data);
      case "/":
        return new NumberValue(a.data / b.data);
      default:
        return new NumberValue(a.data % b.data);
    }
  }
  let right = b;
  if (a instanceof DateValue && b instanceof TextValue)
    right = parseDurationValue(b.raw(), env) ?? b;
  if (a instanceof DateValue && right instanceof DurationValue) {
    if (op !== "+" && op !== "-")
      obsidianThrows("only + and - work on a date");
    return right.addTo(a, op === "-" ? -1 : 1);
  }
  if (a instanceof DurationValue && right instanceof NumberValue && (op === "*" || op === "/")) {
    const k = op === "*" ? right.data : 1 / right.data;
    const p = a.parts;
    return new DurationValue({ years: p.years * k, months: p.months * k, days: p.days * k, hours: p.hours * k, minutes: p.minutes * k, seconds: p.seconds * k, milliseconds: p.milliseconds * k }, env);
  }
  if (a instanceof DurationValue && right instanceof DurationValue && (op === "+" || op === "-")) {
    const s = op === "+" ? 1 : -1;
    const p = a.parts;
    const q = right.parts;
    return new DurationValue({ years: p.years + s * q.years, months: p.months + s * q.months, days: p.days + s * q.days, hours: p.hours + s * q.hours, minutes: p.minutes + s * q.minutes, seconds: p.seconds + s * q.seconds, milliseconds: p.milliseconds + s * q.milliseconds }, env);
  }
  if (a instanceof ListValue && right instanceof ListValue && op === "+") {
    charge(a.length() + right.length());
    return new ListValue([...a.data, ...right.data]);
  }
  if (op === "+" && (a instanceof TextValue || right instanceof TextValue)) {
    const x = a === NULL ? "" : a.text();
    const y = right === NULL ? "" : right.text();
    building(x.length + y.length);
    return new TextValue(x + y);
  }
  if (op === "-" && a instanceof DateValue && right instanceof DateValue)
    return DurationValue.fromMs(a.instant - right.instant, env);
  if (a === NULL || right === NULL)
    return NULL;
  return obsidianThrows(`${op} can't join a ${a.constructor.typeName} and a ${right.constructor.typeName}`);
}

// ../packages/filters/src/bases/plain.ts
var PLAIN_MAX = 64 * 1024;
function plain(value, room) {
  charge(1);
  if (value instanceof NullValue)
    return taking(room, 5, null);
  if (value instanceof ErrorValue)
    return obsidianThrows(value.message);
  if (value instanceof BooleanValue)
    return taking(room, 6, value.data);
  if (value instanceof NumberValue)
    return Number.isFinite(value.data) ? taking(room, 26, value.data) : unsure("a number that is no number, in JSON");
  if (value instanceof LinkValue)
    return text2(room, value.text());
  if (value instanceof TextValue)
    return text2(room, value.raw());
  if (value instanceof DateValue)
    return text2(room, value.text());
  if (value instanceof ListValue) {
    const list = value.ordered();
    const out = [];
    taking(room, 2, null);
    for (let i = 0;i < list.data.length; i++)
      out.push(plain(list.get(i), room));
    return out;
  }
  return unsure(`a ${value.constructor.typeName} as plain JSON`);
}
function text2(room, written) {
  chars(written.length);
  return taking(room, JSON.stringify(written).length + 1, written);
}
function taking(room, size, value) {
  room.left -= size;
  if (room.left < 0)
    unsure("formula values too long to send");
  return value;
}

// ../packages/filters/src/index.ts
var FUNCTIONS = new Set(["today", "now", "date", "if"]);
var METHODS2 = new Set([
  "hasTag",
  "inFolder",
  "hasProperty",
  "hasLink",
  "contains",
  "containsAny",
  "containsAll",
  "startsWith",
  "endsWith",
  "isEmpty",
  "lower",
  "length"
]);
function parseFilter(source, use, options = {}) {
  try {
    return { ok: true, value: build(source, use, use === "subscription" && options.lenient === true) };
  } catch (e) {
    return { ok: false, error: { error: e instanceof Error ? e.message : String(e) } };
  }
}
function build(source, use, lenient) {
  if (typeof source === "string")
    return lenient ? lenientLeaf(source) : strictLeaf(source, use);
  if (source && typeof source === "object" && !Array.isArray(source)) {
    const keys = Object.keys(source);
    const list = source[keys[0]];
    const isGroup = keys.length === 1 && ["and", "or", "not"].includes(keys[0]);
    if (lenient && (!isGroup || !Array.isArray(list) || list.length === 0))
      return { skip: JSON.stringify(source) };
    if (lenient && keys[0] === "not" && Array.isArray(list) && readAsAnd(list))
      return { skip: JSON.stringify(source) };
    if (!isGroup)
      throw new FilterSyntaxError("a group must be one of and, or, not");
    if (!Array.isArray(list))
      throw new FilterSyntaxError(`"${keys[0]}" must hold a list`);
    const items = list.map((x) => build(x, use, lenient));
    return keys[0] === "and" ? { and: items } : keys[0] === "or" ? { or: items } : { not: items };
  }
  if (lenient)
    return { skip: JSON.stringify(source) ?? String(source) };
  throw new FilterSyntaxError("a filter is an expression or an and/or/not group");
}
var EMPTY_SHAPE = { kind: "empty", size: 0 };
var LEAF_SHAPE = { kind: "leaf", size: 1 };
function obsidianShape(node) {
  if (!node || typeof node !== "object" || Array.isArray(node))
    return LEAF_SHAPE;
  const keys = Object.keys(node);
  const list = node[keys[0]];
  if (keys.length !== 1 || !["and", "or", "not"].includes(keys[0]) || !Array.isArray(list))
    return LEAF_SHAPE;
  const parts = list.map(obsidianShape).filter((s) => s.kind !== "empty");
  if (!parts.length)
    return EMPTY_SHAPE;
  if (keys[0] === "not") {
    if (parts.length === 1 && parts[0].kind === "not")
      return parts[0].only ?? { kind: "and", size: parts[0].size };
    return { kind: "not", size: parts.length, only: parts.length === 1 ? parts[0] : undefined };
  }
  if (parts.length === 1)
    return parts[0];
  const kind = keys[0];
  return { kind, size: parts.reduce((n, s) => n + (s.kind === kind ? s.size : 1), 0) };
}
function readAsAnd(parts) {
  const shapes = parts.map(obsidianShape).filter((s) => s.kind !== "empty");
  return shapes.length === 1 && shapes[0].kind === "not" && shapes[0].size > 1;
}
function strictLeaf(source, use) {
  const expr = parseExpr(source);
  check2(expr, use);
  return { expr, source };
}
function lenientLeaf(source) {
  try {
    return { bases: parseBases(source), source };
  } catch (e) {
    if (e instanceof FilterSyntaxError)
      return { skip: source };
    throw e;
  }
}
function fileFieldOf(path) {
  if (path[0] === "file")
    return path[1]?.toLowerCase() ?? null;
  if (path[0] === "this" && path[1] === "file")
    return path[2]?.toLowerCase() ?? null;
  return null;
}
function check2(expr, use) {
  walk(expr, (e) => {
    if (e.k === "call" && !FUNCTIONS.has(e.fn))
      throw new FilterSyntaxError(`unknown function "${e.fn}"`);
    if (e.k === "method" && !METHODS2.has(e.name))
      throw new FilterSyntaxError(`unknown method "${e.name}"`);
    if (e.k === "name" && e.path[0] === "formula")
      throw new FilterSyntaxError("formulas are not supported");
    const field = e.k === "name" ? fileFieldOf(e.path) : null;
    if (field !== null && !FILE_FIELDS.has(field))
      throw new FilterSyntaxError(`unknown file field "file.${field}"`);
    if (use !== "rule")
      return;
    if (e.k === "name" && e.path[0] === "this")
      throw new FilterSyntaxError('a sharing rule can only look at the file itself, not "this"');
    if (e.k === "call" && (e.fn === "today" || e.fn === "now"))
      throw new FilterSyntaxError("a sharing rule cannot depend on the date");
    if (e.k === "method" && e.name === "hasLink")
      throw new FilterSyntaxError("a sharing rule cannot depend on links to other files");
  });
}
function skippedLeaves(ast) {
  const out = new Set;
  const visit = (node) => {
    if ("skip" in node)
      out.add(node.skip);
    else if ("and" in node)
      node.and.forEach(visit);
    else if ("or" in node)
      node.or.forEach(visit);
    else if ("not" in node)
      node.not.forEach(visit);
  };
  visit(ast);
  return [...out];
}
function matchesOrError(ast, file, ctx = {}) {
  try {
    return { ok: true, value: run(ast, file, ctx) };
  } catch (e) {
    return { ok: false, error: { error: e instanceof Error ? e.message : String(e) } };
  }
}
function run(ast, file, ctx) {
  if ("and" in ast)
    return ast.and.every((x) => run(x, file, ctx));
  if ("or" in ast)
    return ast.or.some((x) => run(x, file, ctx));
  if ("not" in ast)
    return !ast.not.some((x) => run(x, file, ctx));
  if ("skip" in ast)
    throw new FilterEvalError(`skipped: ${ast.skip}`);
  if ("bases" in ast)
    throw new FilterEvalError(`a lenient leaf has no strict answer: ${ast.source}`);
  return truthy(evaluate(ast.expr, file, ctx));
}
var FILE_WORK = 50000;
var TRUE = 1;
var FALSE = 2;
var THROWS = 4;
var ANY2 = TRUE | FALSE | THROWS;
function matchesLenient(ast, file, ctx = {}) {
  const zoneOffset = ctx.zoneOffset ?? 0;
  const evaluation = new Evaluation({
    now: ctx.now ?? Date.now(),
    offsetAt: ctx.offsetAt ?? (() => zoneOffset),
    vault: ctx.vault ?? null,
    formulas: ctx.formulas ?? null,
    thisFile: ctx.this ?? null
  });
  const thrown = [];
  const value = metered(new WorkBudget(FILE_WORK, ctx.work ?? null), () => {
    const entry = new Entry(file, evaluation);
    return (answers2(ast, entry, evaluation, thrown) & TRUE) !== 0;
  });
  return { value, thrown };
}
function formulaValues(names, file, ctx = {}) {
  const zoneOffset = ctx.zoneOffset ?? 0;
  const evaluation = new Evaluation({
    now: ctx.now ?? Date.now(),
    offsetAt: ctx.offsetAt ?? (() => zoneOffset),
    vault: ctx.vault ?? null,
    formulas: ctx.formulas ?? null,
    thisFile: ctx.this ?? null
  });
  const values = Object.create(null);
  const unsure = [];
  const room = { left: PLAIN_MAX };
  metered(new WorkBudget(FILE_WORK, ctx.work ?? null), () => {
    const entry = new Entry(file, evaluation);
    for (const name of names) {
      const left = room.left;
      try {
        const value = entry.formula(name);
        values[name] = value === null ? null : plain(value, room);
      } catch {
        values[name] = null;
        unsure.push(name);
        room.left = left;
      }
    }
  });
  return { values, unsure };
}
function answers2(ast, entry, evaluation, thrown) {
  const each = (items) => items.map((x) => () => answers2(x, entry, evaluation, thrown));
  if ("and" in ast)
    return conjunction(each(ast.and));
  if ("or" in ast)
    return disjunction(each(ast.or));
  if ("not" in ast) {
    const inner = disjunction(each(ast.not));
    return inner & THROWS | (inner & TRUE ? FALSE : 0) | (inner & FALSE ? TRUE : 0);
  }
  if ("skip" in ast)
    return ANY2;
  if ("expr" in ast)
    throw new FilterEvalError("a strict leaf in a lenient filter");
  try {
    return evaluateBases(ast.bases, entry, evaluation).isTruthy() ? TRUE : FALSE;
  } catch (e) {
    if (e instanceof BasesError)
      return THROWS;
    if (!thrown.includes(ast.source))
      thrown.push(ast.source);
    return ANY2;
  }
}
function conjunction(parts) {
  let out = 0;
  for (const part of parts) {
    const a = part();
    out |= a & (FALSE | THROWS);
    if (!(a & TRUE))
      return out;
  }
  return out | TRUE;
}
function disjunction(parts) {
  let out = 0;
  for (const part of parts) {
    const a = part();
    out |= a & (TRUE | THROWS);
    if (!(a & FALSE))
      return out;
  }
  return out | FALSE;
}
function dependsOnTime(ast) {
  if ("and" in ast)
    return ast.and.some(dependsOnTime);
  if ("or" in ast)
    return ast.or.some(dependsOnTime);
  if ("not" in ast)
    return ast.not.some(dependsOnTime);
  if ("skip" in ast)
    return false;
  let found = false;
  if ("bases" in ast) {
    walkBases(ast.bases, (e) => {
      if (e.k === "call" && !e.subject && ["today", "now"].includes(e.name.toLowerCase()))
        found = true;
      if ((e.k === "ident" || e.k === "member") && e.name.toLowerCase() === "formula")
        found = true;
    });
    return found;
  }
  walk(ast.expr, (e) => {
    if (e.k === "call" && (e.fn === "today" || e.fn === "now"))
      found = true;
  });
  return found;
}

// ../packages/calendar/src/dates.ts
var DAY3 = /^(\d{4})-(\d{2})-(\d{2})$/;
var DAY_TIME = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/;
var WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
var pad = (n, w = 2) => String(n).padStart(w, "0");
function parseWhen(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const day = `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`;
    const minutes = value.getUTCHours() * 60 + value.getUTCMinutes();
    return { day, minutes: minutes === 0 ? null : minutes };
  }
  if (typeof value !== "string")
    return null;
  const text = value.trim();
  const d = DAY3.exec(text);
  if (d)
    return validDay(+d[1], +d[2], +d[3]) ? { day: text, minutes: null } : null;
  const t = DAY_TIME.exec(text);
  if (!t)
    return null;
  const [, y, m, dd, hh, mm] = t;
  if (!validDay(+y, +m, +dd) || +hh > 23 || +mm > 59)
    return null;
  return { day: `${y}-${m}-${dd}`, minutes: +hh * 60 + +mm };
}
function validDay(y, m, d) {
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
}
var isLeap = (y) => y % 4 === 0 && y % 100 !== 0 || y % 400 === 0;
function daysInMonth(y, m) {
  return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}
var clock = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
function parseClock(text) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!m || +m[1] > 23 || +m[2] > 59)
    return null;
  return +m[1] * 60 + +m[2];
}
var formatters = new Map;
// ../packages/calendar/src/repeat.ts
var SHORT = WEEKDAYS.map((w) => w.slice(0, 3));
// ../packages/calendar/src/reminders.ts
var UNIT_MINUTES = { minute: 1, hour: 60, day: 1440, week: 10080 };
var ALL_DAY_REMINDER_TIME = 9 * 60;
function parseReminder(text) {
  const t = text.trim().replace(/\s+/g, " ").toLowerCase();
  if (t === "none")
    return "none";
  if (t === "at the start")
    return { kind: "before", minutes: 0 };
  const onDay = /^on the day at (\d{1,2}:\d{2})$/.exec(t);
  if (onDay) {
    const at = parseClock(onDay[1]);
    return at === null ? null : { kind: "dayAt", days: 0, at };
  }
  const daysAt = /^(\d+) (day|days|week|weeks) before at (\d{1,2}:\d{2})$/.exec(t);
  if (daysAt) {
    const at = parseClock(daysAt[3]);
    if (at === null || !pluralOk(+daysAt[1], daysAt[2]))
      return null;
    const days = +daysAt[1] * (daysAt[2].startsWith("week") ? 7 : 1);
    return { kind: "dayAt", days, at };
  }
  const before = /^(\d+) (minute|minutes|hour|hours|day|days|week|weeks) before$/.exec(t);
  if (!before || !pluralOk(+before[1], before[2]))
    return null;
  return { kind: "before", minutes: +before[1] * UNIT_MINUTES[before[2].replace(/s$/, "")] };
}
var pluralOk = (n, unit) => n >= 1 && n <= 9999 && n === 1 === !unit.endsWith("s");
var BUILT_IN_DEFAULTS = {
  timed: [{ kind: "before", minutes: 10 }],
  allDay: [{ kind: "dayAt", days: 0, at: ALL_DAY_REMINDER_TIME }]
};
// ../packages/calendar/src/deadline.ts
var DONE_WORDS = new Set(["true", "yes", "done", "complete", "completed", "finished"]);

// ../packages/calendar/src/event.ts
var PROP = {
  start: "Start",
  end: "End",
  title: "Title",
  repeat: "Repeat",
  until: "Repeat Until",
  pauses: "Repeat Pauses",
  changes: "Repeat Changes",
  repeatOf: "Repeat Of",
  reminders: "Reminders",
  location: "Location",
  color: "Color",
  zone: "Time Zone",
  ink: "Ink",
  deadline: "Deadline",
  done: "Done"
};
function prop(properties, name) {
  if (name in properties)
    return properties[name];
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(properties))
    if (k.toLowerCase() === lower)
      return v;
  return;
}
function listOf(value) {
  if (value === null || value === undefined)
    return [];
  const items = Array.isArray(value) ? value : [value];
  return items.filter((x) => x !== null && x !== undefined).map((x) => x instanceof Date ? x.toISOString().slice(0, 10) : String(x).trim()).filter(Boolean);
}
// ../packages/calendar/src/property-names.ts
var FIELDS = Object.keys(PROP);
var DEFAULT_NAMES = Object.fromEntries(FIELDS.map((f) => [f, [PROP[f]]]));
var coordinatesOf = (locationKey) => `${locationKey.trim()} Coordinates`;
function propertyNames(overrides, base = DEFAULT_NAMES) {
  const out = {};
  for (const field of FIELDS) {
    const own = (overrides?.[field] ?? []).map((n) => n.trim()).filter(Boolean);
    const list = own.length ? own : [...base[field]];
    const unique = [];
    for (const name of [...list, PROP[field]])
      if (!unique.some((u) => u.toLowerCase() === name.toLowerCase()))
        unique.push(name);
    out[field] = unique;
  }
  return out;
}
function fieldOf(standardName) {
  const lower = standardName.toLowerCase();
  for (const field of FIELDS) {
    if (PROP[field].toLowerCase() === lower)
      return { field, coordinates: false };
  }
  if (lower === coordinatesOf(PROP.location).toLowerCase())
    return { field: "location", coordinates: true };
  return null;
}
function parseNamesEntries(items) {
  const out = {};
  for (const item of items) {
    const colon = item.indexOf(":");
    if (colon < 0)
      continue;
    const hit = fieldOf(item.slice(0, colon).trim());
    if (!hit || hit.coordinates)
      continue;
    const list = item.slice(colon + 1).split(",").map((n) => n.trim()).filter(Boolean);
    if (list.length)
      out[hit.field] = list;
  }
  return out;
}
function namesEntriesOf(value) {
  const out = [];
  const add = (item) => {
    if (item === null || item === undefined)
      return;
    if (typeof item === "object" && !Array.isArray(item)) {
      for (const [k, v] of Object.entries(item))
        out.push(`${k}: ${Array.isArray(v) ? v.join(", ") : String(v ?? "")}`);
    } else if (typeof item === "string")
      out.push(item);
  };
  if (Array.isArray(value))
    value.forEach(add);
  else
    add(value);
  return out;
}

// ../packages/calendar/src/calendars.ts
var CALENDARS_NOTE = "Calendar/Calendars.md";
var DEFAULT_COLOR = "#4f6bed";
var DEFAULT_SETTINGS = {
  folders: ["Calendar"],
  newEventsFolder: "Calendar/Entries",
  inkFolder: "Calendar/Ink",
  defaultReminders: { timed: null, allDay: null },
  defaultColor: DEFAULT_COLOR,
  colorBy: null,
  propertyNames: {}
};
var SETTINGS_PROP = {
  folders: "Calendar Folders",
  newEventsFolder: "New Events Folder",
  inkFolder: "Ink Folder",
  defaultReminders: "Default Reminders",
  defaultAllDayReminders: "Default All-Day Reminders",
  defaultColor: "Default Color",
  colorBy: "Color By",
  propertyNames: "Property Names",
  legacyCalendars: "Calendars"
};
function hexColor(text) {
  const t = text.trim();
  if (/^#?[0-9a-f]{6}$/i.test(t) || /^#?[0-9a-f]{3}$/i.test(t))
    return t.startsWith("#") ? t.toLowerCase() : `#${t.toLowerCase()}`;
  return null;
}
function colorText(value) {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 999999)
    return String(value).padStart(6, "0");
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
function remindersList(properties, key) {
  const value = prop(properties, key);
  if (value === undefined || value === null)
    return null;
  const items = listOf(value);
  const out = [];
  for (const item of items) {
    const r = parseReminder(item);
    if (r === "none")
      return [];
    if (r)
      out.push(r);
  }
  return items.length ? out.length ? out : null : [];
}
function legacyCalendars(properties) {
  return listOf(prop(properties, SETTINGS_PROP.legacyCalendars)).map((line) => {
    let color = null;
    const reminders = [];
    let none = false;
    for (const item of line.split(",").slice(1).map((s) => s.trim()).filter(Boolean)) {
      const hex = hexColor(item);
      if (hex) {
        color = hex;
        continue;
      }
      const r = parseReminder(item);
      if (r === "none")
        none = true;
      else if (r)
        reminders.push(r);
    }
    return { color, reminders: none ? [] : reminders.length ? reminders : null };
  });
}
function legacyReminders(calendars, allDay) {
  if (calendars.every((c) => c.reminders === null))
    return null;
  const builtIn = allDay ? BUILT_IN_DEFAULTS.allDay : BUILT_IN_DEFAULTS.timed;
  const lists = calendars.map((c) => (c.reminders ?? builtIn).map((r) => JSON.stringify(r)));
  return (calendars[0].reminders ?? builtIn).filter((_, i) => lists.every((list) => list.includes(lists[0][i])));
}
function readCalendarSettings(properties) {
  if (!properties)
    return DEFAULT_SETTINGS;
  const str = (key) => {
    const v = prop(properties, key);
    return typeof v === "string" && v.trim() ? v.trim().replace(/^\[\[|\]\]$/g, "") : null;
  };
  const legacy = legacyCalendars(properties);
  const timed = remindersList(properties, SETTINGS_PROP.defaultReminders);
  const allDay = remindersList(properties, SETTINGS_PROP.defaultAllDayReminders);
  const hasOwnDefaults = prop(properties, SETTINGS_PROP.defaultReminders) !== undefined || prop(properties, SETTINGS_PROP.defaultAllDayReminders) !== undefined;
  const color = colorText(prop(properties, SETTINGS_PROP.defaultColor));
  const folders = listOf(prop(properties, SETTINGS_PROP.folders)).map((f) => f.replace(/^\/+|\/+$/g, "")).filter(Boolean);
  return {
    folders: folders.length ? folders : DEFAULT_SETTINGS.folders,
    newEventsFolder: str(SETTINGS_PROP.newEventsFolder) ?? DEFAULT_SETTINGS.newEventsFolder,
    inkFolder: str(SETTINGS_PROP.inkFolder) ?? DEFAULT_SETTINGS.inkFolder,
    defaultReminders: hasOwnDefaults || !legacy.length ? { timed, allDay } : { timed: legacyReminders(legacy, false), allDay: legacyReminders(legacy, true) },
    defaultColor: (color && hexColor(color)) ?? legacy[0]?.color ?? DEFAULT_COLOR,
    colorBy: str(SETTINGS_PROP.colorBy),
    propertyNames: parseNamesEntries(namesEntriesOf(prop(properties, SETTINGS_PROP.propertyNames)))
  };
}
// ../packages/calendar/src/names.ts
var FORBIDDEN = /[\\/:*?"<>|#^[\]]/g;
var cleanName = (title) => title.replace(FORBIDDEN, " ").replace(/\s+/g, " ").trim().replace(/^\.+/, "").slice(0, 180);
function nameForEvent(title, day, minutes, taken) {
  const clean = cleanName(title);
  if (!clean) {
    const base = `Event ${day}${minutes === null ? "" : ` ${clock(minutes).replace(":", ".")}`}`;
    return { name: unique(base, taken), title };
  }
  if (!taken(clean))
    return { name: clean, title: clean === title ? null : title };
  return { name: unique(`${clean} ${day}`, taken), title };
}
function unique(base, taken) {
  if (!taken(base))
    return base;
  for (let n = 2;; n++)
    if (!taken(`${base} ${n}`))
      return `${base} ${n}`;
}
// ../packages/calendar/src/quick-add.ts
var TIME = String.raw`(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?`;
var UNIT = String.raw`(?:minute|minutes|min|mins|hour|hours|h|day|days|week|weeks)`;
// ../packages/calendar/src/views/view-types.ts
var VIEW_ID = "oxidian-calendar";
var LEGACY_VIEW_TYPES = {
  "oxidian-calendar-month": "month",
  "oxidian-calendar-week": "week",
  "oxidian-calendar-schedule": "schedule"
};
var CALENDAR_TYPES = [VIEW_ID, ...Object.keys(LEGACY_VIEW_TYPES)];
// ../packages/calendar/src/views/view-sort.ts
var collator = new Intl.Collator(undefined, { sensitivity: "base" });
// ../packages/calendar/examples/emoji-ranges.json
var emoji_ranges_default = {
  about: "The code points an icon must hold to count as an emoji (drawn by the phone; anything else is an Obsidian icon id, which only Obsidian can draw): Unicode Extended_Pictographic (emoji-data 15), the regional indicators (flags) and the keycap mark, as inclusive ranges. Read by packages/calendar/src/views/entry-label.ts; the Kotlin port (Views.kt EMOJI_RANGES) keeps a copy that its ExamplesTest checks against this file.",
  ranges: [
    [
      "U+00A9",
      "U+00A9"
    ],
    [
      "U+00AE",
      "U+00AE"
    ],
    [
      "U+203C",
      "U+203C"
    ],
    [
      "U+2049",
      "U+2049"
    ],
    [
      "U+20E3",
      "U+20E3"
    ],
    [
      "U+2122",
      "U+2122"
    ],
    [
      "U+2139",
      "U+2139"
    ],
    [
      "U+2194",
      "U+2199"
    ],
    [
      "U+21A9",
      "U+21AA"
    ],
    [
      "U+231A",
      "U+231B"
    ],
    [
      "U+2328",
      "U+2328"
    ],
    [
      "U+2388",
      "U+2388"
    ],
    [
      "U+23CF",
      "U+23CF"
    ],
    [
      "U+23E9",
      "U+23F3"
    ],
    [
      "U+23F8",
      "U+23FA"
    ],
    [
      "U+24C2",
      "U+24C2"
    ],
    [
      "U+25AA",
      "U+25AB"
    ],
    [
      "U+25B6",
      "U+25B6"
    ],
    [
      "U+25C0",
      "U+25C0"
    ],
    [
      "U+25FB",
      "U+25FE"
    ],
    [
      "U+2600",
      "U+2605"
    ],
    [
      "U+2607",
      "U+2612"
    ],
    [
      "U+2614",
      "U+2685"
    ],
    [
      "U+2690",
      "U+2705"
    ],
    [
      "U+2708",
      "U+2712"
    ],
    [
      "U+2714",
      "U+2714"
    ],
    [
      "U+2716",
      "U+2716"
    ],
    [
      "U+271D",
      "U+271D"
    ],
    [
      "U+2721",
      "U+2721"
    ],
    [
      "U+2728",
      "U+2728"
    ],
    [
      "U+2733",
      "U+2734"
    ],
    [
      "U+2744",
      "U+2744"
    ],
    [
      "U+2747",
      "U+2747"
    ],
    [
      "U+274C",
      "U+274C"
    ],
    [
      "U+274E",
      "U+274E"
    ],
    [
      "U+2753",
      "U+2755"
    ],
    [
      "U+2757",
      "U+2757"
    ],
    [
      "U+2763",
      "U+2767"
    ],
    [
      "U+2795",
      "U+2797"
    ],
    [
      "U+27A1",
      "U+27A1"
    ],
    [
      "U+27B0",
      "U+27B0"
    ],
    [
      "U+27BF",
      "U+27BF"
    ],
    [
      "U+2934",
      "U+2935"
    ],
    [
      "U+2B05",
      "U+2B07"
    ],
    [
      "U+2B1B",
      "U+2B1C"
    ],
    [
      "U+2B50",
      "U+2B50"
    ],
    [
      "U+2B55",
      "U+2B55"
    ],
    [
      "U+3030",
      "U+3030"
    ],
    [
      "U+303D",
      "U+303D"
    ],
    [
      "U+3297",
      "U+3297"
    ],
    [
      "U+3299",
      "U+3299"
    ],
    [
      "U+1F000",
      "U+1F0FF"
    ],
    [
      "U+1F10D",
      "U+1F10F"
    ],
    [
      "U+1F12F",
      "U+1F12F"
    ],
    [
      "U+1F16C",
      "U+1F171"
    ],
    [
      "U+1F17E",
      "U+1F17F"
    ],
    [
      "U+1F18E",
      "U+1F18E"
    ],
    [
      "U+1F191",
      "U+1F19A"
    ],
    [
      "U+1F1AD",
      "U+1F1FF"
    ],
    [
      "U+1F201",
      "U+1F20F"
    ],
    [
      "U+1F21A",
      "U+1F21A"
    ],
    [
      "U+1F22F",
      "U+1F22F"
    ],
    [
      "U+1F232",
      "U+1F23A"
    ],
    [
      "U+1F23C",
      "U+1F23F"
    ],
    [
      "U+1F249",
      "U+1F3FA"
    ],
    [
      "U+1F400",
      "U+1F53D"
    ],
    [
      "U+1F546",
      "U+1F64F"
    ],
    [
      "U+1F680",
      "U+1F6FF"
    ],
    [
      "U+1F774",
      "U+1F77F"
    ],
    [
      "U+1F7D5",
      "U+1F7FF"
    ],
    [
      "U+1F80C",
      "U+1F80F"
    ],
    [
      "U+1F848",
      "U+1F84F"
    ],
    [
      "U+1F85A",
      "U+1F85F"
    ],
    [
      "U+1F888",
      "U+1F88F"
    ],
    [
      "U+1F8AE",
      "U+1F8FF"
    ],
    [
      "U+1F90C",
      "U+1F93A"
    ],
    [
      "U+1F93C",
      "U+1F945"
    ],
    [
      "U+1F947",
      "U+1FAFF"
    ],
    [
      "U+1FC00",
      "U+1FFFD"
    ]
  ]
};

// ../packages/calendar/src/views/entry-label.ts
var EMOJI_RANGES = emoji_ranges_default.ranges.map(([from, to]) => [parseInt(from.slice(2), 16), parseInt(to.slice(2), 16)]);
// src/core/locations.ts
function locationNames(locationProps) {
  return propertyNames({ location: locationProps }).location;
}
function locationIn(properties, names) {
  for (const name of names) {
    const found = propIn(properties, name);
    if (found)
      return found;
  }
  return null;
}
var MAX_HOPS = 5;
var WHOLE_LINK = /^\[\[([^[\]|]+?)(?:\|([^[\]]*))?\]\]$/;
var COORDINATES = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*(?:#([0-9a-f]{8}))?\s*$/i;
function propIn(properties, name) {
  if (Object.hasOwn(properties, name))
    return { key: name, value: properties[name] };
  const lower = name.toLowerCase();
  const key = Object.keys(properties).find((k) => k.toLowerCase() === lower);
  return key === undefined ? null : { key, value: properties[key] };
}
function locationText(value) {
  const plain = (v) => typeof v === "string" || typeof v === "number" ? String(v).trim() || null : null;
  const text = plain(value);
  if (text)
    return text;
  if (Array.isArray(value) && value.length === 1 && Array.isArray(value[0]) && value[0].length === 1) {
    const inner = plain(value[0][0]);
    if (inner)
      return `[[${inner}]]`;
  }
  return null;
}
function linkTarget(value) {
  const text = locationText(value);
  const m = text ? WHOLE_LINK.exec(text) : null;
  const target = m?.[1].split("#")[0].trim();
  return target || null;
}
function addressFingerprint(address) {
  let hash = 2166136261;
  for (const char of address.trim()) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
function parseCoordinates(value, address) {
  if (typeof value !== "string")
    return null;
  const m = COORDINATES.exec(value);
  if (!m || m[3]?.toLowerCase() !== addressFingerprint(address))
    return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180)
    return null;
  return { lat, lng };
}
function aliasesOf(properties) {
  const found = [];
  for (const [key, value] of Object.entries(properties)) {
    if (!/^alias(es)?$/i.test(key))
      continue;
    const items = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
    for (const item of items) {
      if (typeof item !== "string" && typeof item !== "number")
        continue;
      const alias = String(item).trim();
      if (alias && !found.includes(alias))
        found.push(alias);
    }
  }
  return found;
}
function linkedLocation(properties, path, lookup, locationProps) {
  const via = [];
  const names = locationNames(locationProps);
  let target = linkTarget(locationIn(properties, names)?.value);
  if (!target)
    return { place: null, via };
  const seen = new Set([path.toLowerCase()]);
  let from = path;
  while (target && via.length < MAX_HOPS) {
    const note = lookup.find(target, from);
    if (!note || seen.has(note.path.toLowerCase()))
      return { place: null, via };
    via.push(note.fileId);
    seen.add(note.path.toLowerCase());
    const found = locationIn(note.properties, names);
    const text = locationText(found?.value);
    if (!found || !text)
      return { place: null, via };
    const next = linkTarget(found.value);
    if (!next) {
      const coordinates = propIn(note.properties, `${found.key.trim()} Coordinates`)?.value;
      return { place: { address: text, coordinates: parseCoordinates(coordinates, text) }, via };
    }
    target = next;
    from = note.path;
  }
  return { place: null, via };
}

// src/core/base-facts.ts
var BASE_KEYS = ["filters", "views", "formulas", "properties"];
var BASE_READ_MAX = 256 * 1024;
var isBasePath = (path) => extensionOf2(path) === "base";
function readBaseFacts(text) {
  const read = readYaml(text);
  if (!read.ok)
    return { error: read.error === "invalid" ? `not YAML: ${read.message}` : "too-large" };
  const doc = read.value;
  if (doc === null || doc === undefined)
    return EMPTY_FACTS;
  if (typeof doc !== "object" || Array.isArray(doc))
    return { error: "not a YAML mapping" };
  const properties = {};
  for (const key of BASE_KEYS)
    if (Object.hasOwn(doc, key))
      properties[key] = doc[key];
  return { ...EMPTY_FACTS, properties };
}
function baseFactsText(text) {
  return jsonWithin(readBaseFacts(text), BASE_READ_MAX) ?? TOO_LARGE2;
}
var TOO_LARGE2 = JSON.stringify({ error: "too-large" });
function storedBaseFacts(row) {
  if (!row.base_facts || row.base_hash !== row.hash || !isBasePath(row.path))
    return null;
  let parsed;
  try {
    parsed = JSON.parse(row.base_facts);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || "error" in parsed)
    return null;
  return parsed;
}

// src/core/rows.ts
var handedFrom = (row) => !row.handed_from ? [] : row.handed_from.startsWith("[") ? JSON.parse(row.handed_from) : [row.handed_from];
var pathKey = (path, scope, owner) => (scope === "person" ? `${owner}\x00${path}` : `\x00${path}`).toLowerCase();
function getFile(sql, fileId) {
  return sql.all("SELECT * FROM files WHERE file_id = ?", fileId)[0] ?? null;
}
function chunksOf(sql, fileId, version) {
  return sql.all("SELECT hash, size FROM file_chunks WHERE file_id = ? AND version = ? ORDER BY ord", fileId, version);
}
function toMeta(sql, row, level) {
  const meta = {
    fileId: row.file_id,
    path: row.path,
    kind: row.kind,
    scope: row.scope,
    owner: row.owner,
    version: row.version,
    hash: row.hash,
    size: row.size,
    mtime: row.mtime,
    deleted: !!row.deleted,
    level
  };
  if (row.kind === "blob" && !row.deleted)
    meta.chunks = chunksOf(sql, row.file_id, row.content_version ?? row.version);
  return meta;
}

// src/core/filter-vault.ts
function factsCurrent(stored) {
  return typeof stored === "object" && stored !== null && stored.reader === FACTS_READER;
}
function keptFacts(row) {
  if (!row.facts)
    return;
  try {
    return JSON.parse(row.facts);
  } catch {
    return;
  }
}
function viewOf(row, kept) {
  if (!row.facts)
    return row.kind === "note" ? null : storedBaseFacts(row) ?? EMPTY_FACTS;
  return viewFacts(kept);
}
function factsOf(row) {
  return viewOf(row, keptFacts(row));
}
function lenientFactsOf(row) {
  const kept = keptFacts(row);
  const facts = viewOf(row, kept);
  if (!facts)
    return { facts: EMPTY_FACTS, unread: true };
  return { facts, unread: !!row.facts && !factsCurrent(kept) };
}
function lenientFile(row, path, read, text) {
  const file = { path, facts: read.facts };
  if (read.unread)
    file.unread = true;
  if (row.kind === "note")
    file.text = text;
  else
    file.size = row.size;
  return file;
}
var lastPart3 = (path) => path.slice(path.lastIndexOf("/") + 1);

class VaultNames {
  sql;
  byName = null;
  constructor(sql) {
    this.sql = sql;
  }
  ids(name) {
    if (!this.byName) {
      const byName = new Map;
      for (const row of this.sql.all("SELECT file_id, path_key FROM files WHERE deleted = 0")) {
        const key = row.path_key;
        const stored = key.slice(Math.max(key.lastIndexOf("/"), key.lastIndexOf("\x00")) + 1);
        const ids = byName.get(stored);
        if (ids)
          ids.push(row.file_id);
        else
          byName.set(stored, [row.file_id]);
      }
      this.byName = byName;
    }
    return this.byName.get(name) ?? [];
  }
}

class ReaderVault {
  sql;
  names;
  visible;
  shown;
  text;
  byName = new Map;
  constructor(sql, names, visible, shown, text) {
    this.sql = sql;
    this.names = names;
    this.visible = visible;
    this.shown = shown;
    this.text = text;
  }
  named(name) {
    return this.seen(name).map((s) => s.file.path);
  }
  file(path) {
    return this.entry(path)?.file ?? null;
  }
  entry(path) {
    return this.seen(lastPart3(path).toLowerCase()).find((s) => s.file.path === path) ?? null;
  }
  seen(name) {
    const known = this.byName.get(name);
    if (known)
      return known;
    const stored = new Set([name]);
    const clash = /^(.*) \([^()]*\)(\.[^./]*)?$/.exec(name);
    if (clash)
      stored.add(clash[1] + (clash[2] ?? ""));
    const found = [];
    for (const storedName of stored) {
      for (const id of this.names.ids(storedName)) {
        const row = getFile(this.sql, id);
        if (!row || row.deleted || found.some((s) => s.row.file_id === id) || !this.visible(row))
          continue;
        const path = this.shown(row);
        if (lastPart3(path).toLowerCase() !== name)
          continue;
        found.push({ row, file: lenientFile(row, path, lenientFactsOf(row), () => this.text(id)) });
      }
    }
    this.byName.set(name, found);
    return found;
  }
}

// src/core/text-hash.ts
var K = new Uint32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var rotr = (x, n) => x >>> n | x << 32 - n;
function textHash(text) {
  const bytes = new TextEncoder().encode(text);
  const blocks = Math.ceil((bytes.length + 9) / 64);
  const message = new Uint8Array(blocks * 64);
  message.set(bytes);
  message[bytes.length] = 128;
  const view = new DataView(message.buffer);
  view.setUint32(message.length - 8, Math.floor(bytes.length * 8 / 2 ** 32));
  view.setUint32(message.length - 4, bytes.length * 8 >>> 0);
  const hash = new Uint32Array([1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225]);
  const w = new Uint32Array(64);
  for (let block = 0;block < blocks; block++) {
    for (let i = 0;i < 16; i++)
      w[i] = view.getUint32(block * 64 + i * 4);
    for (let i = 16;i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ w[i - 15] >>> 3;
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ w[i - 2] >>> 10;
      w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }
    let a = hash[0];
    let b = hash[1];
    let c = hash[2];
    let d = hash[3];
    let e = hash[4];
    let f = hash[5];
    let g = hash[6];
    let h = hash[7];
    for (let i = 0;i < 64; i++) {
      const t1 = h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i];
      const t2 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + (a & b ^ a & c ^ b & c);
      h = g;
      g = f;
      f = e;
      e = d + t1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = t1 + t2 >>> 0;
    }
    hash[0] += a;
    hash[1] += b;
    hash[2] += c;
    hash[3] += d;
    hash[4] += e;
    hash[5] += f;
    hash[6] += g;
    hash[7] += h;
  }
  return Array.from(hash, (word) => word.toString(16).padStart(8, "0")).join("");
}

// src/core/subscriptions.ts
var SUB_TEXT_MAX = 64 * 1024;
var INK_TEXT_MAX = 256 * 1024;
var PAGE_BYTES = 900 * 1024;
var SUBS_PER_DEVICE = 50;
var REMOVED_KEEP = 2000;
var BATCH_WORK = 5000000;
var TOUCH_WORK = 250000;
var TEXT_HASH_MAX = 1e6;
var TEXT_HASHES_KEPT = 20000;

class Subscriptions {
  sql;
  ports;
  compiled = new Map;
  loaded = false;
  removedKeep = REMOVED_KEEP;
  pending = new Map;
  names = null;
  vaults = new Map;
  formulas = new Map;
  budgets = new Map;
  hashes = new Map;
  files = new Map;
  wide = false;
  batchWork = BATCH_WORK;
  touchWork = TOUCH_WORK;
  textHashMax = TEXT_HASH_MAX;
  loggedHashes = new Map;
  constructor(sql, ports) {
    this.sql = sql;
    this.ports = ports;
  }
  register(reader, device, spec) {
    this.freshBatch();
    const parsed = parseFilter(spec.filter, "subscription", { lenient: spec.lenient === true });
    if (!parsed.ok)
      throw new SyncError("bad-request", undefined, parsed.error);
    const existing = this.sql.all("SELECT COUNT(*) AS n FROM subscriptions WHERE device_id = ? AND sub_id != ?", device, spec.id)[0].n;
    if (existing >= SUBS_PER_DEVICE)
      throw new SyncError("too-large");
    if (spec.zone && zoneOffsetAt(spec.zone, 0) === null)
      throw new SyncError("bad-request", undefined, { error: `unknown time zone ${spec.zone}` });
    const recheck = dependsOnTime(parsed.value) || formulaProps(spec).length ? midnightAfter(this.ports.now(), spec) : null;
    this.sql.tx(() => {
      const old = this.sql.all("SELECT version FROM subscriptions WHERE device_id = ? AND sub_id = ?", device, spec.id)[0];
      this.sql.run("DELETE FROM sub_items WHERE device_id = ? AND sub_id = ?", device, spec.id);
      this.sql.run("DELETE FROM sub_deps WHERE device_id = ? AND sub_id = ?", device, spec.id);
      this.sql.run(`INSERT INTO subscriptions (device_id, sub_id, person_id, spec, recheck_at, version, floor, stamped, skipped) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
				 ON CONFLICT (device_id, sub_id) DO UPDATE SET person_id = excluded.person_id, spec = excluded.spec,
				 recheck_at = excluded.recheck_at, version = excluded.version, floor = excluded.floor, stamped = excluded.stamped,
				 skipped = NULL`, device, spec.id, reader.person, JSON.stringify(spec), recheck, (old?.version ?? 0) + 1, (old?.version ?? 0) + 1, (old?.version ?? 0) + 1);
      this.sql.run("DELETE FROM sub_removed WHERE device_id = ? AND sub_id = ?", device, spec.id);
      this.compiled.delete(key(device, spec.id));
      const sub = this.load(device, spec.id);
      this.wide = true;
      try {
        for (const row of this.sql.all("SELECT * FROM files WHERE deleted = 0 AND scope = 'vault' OR (deleted = 0 AND owner = ?)", reader.person)) {
          const found = this.evaluate(sub, row);
          if (found)
            this.store(sub, row.file_id, found.item, found.via);
        }
      } finally {
        this.wide = false;
      }
    });
    return this.answer(reader, device, spec.id);
  }
  unregister(device, subId) {
    this.sql.run("DELETE FROM sub_items WHERE device_id = ? AND sub_id = ?", device, subId);
    this.sql.run("DELETE FROM sub_deps WHERE device_id = ? AND sub_id = ?", device, subId);
    this.sql.run("DELETE FROM sub_removed WHERE device_id = ? AND sub_id = ?", device, subId);
    this.sql.run("DELETE FROM subscriptions WHERE device_id = ? AND sub_id = ?", device, subId);
    this.compiled.delete(key(device, subId));
  }
  dropDevices(where) {
    const rows = where.device ? this.sql.all("SELECT * FROM subscriptions WHERE device_id = ?", where.device) : this.sql.all("SELECT * FROM subscriptions WHERE person_id = ?", where.person ?? "");
    for (const r of rows)
      this.unregister(r.device_id, r.sub_id);
  }
  answer(reader, device, subId, cursor, since) {
    const sub = this.load(device, subId);
    if (!sub || sub.row.person_id !== reader.person)
      throw new SyncError("not-found");
    if (since !== undefined && !cursor) {
      const changes = this.changesSince(sub, since);
      if (changes)
        return changes;
    }
    let from = 0;
    if (cursor) {
      const m = /^(\d{1,12})\.(\d{1,9})$/.exec(cursor);
      if (!m)
        throw new SyncError("bad-request");
      if (Number(m[1]) !== sub.row.version)
        throw new SyncError("conflict");
      from = Number(m[2]);
    }
    const all = this.window(sub);
    const items = [];
    let bytes = 0;
    let at = from;
    for (;at < all.length; at++) {
      const size = all[at].size;
      if (items.length && bytes + size > PAGE_BYTES)
        break;
      items.push(all[at].item);
      bytes += size;
    }
    const answer = { id: subId, version: sub.row.version, items };
    if (at < all.length)
      answer.cursor = `${sub.row.version}.${at}`;
    if (sub.lenient) {
      answer.skipped = [...sub.skipped];
      answer.unread = this.unreadIn(sub, sub.spec.limit ? new Set(all.map((x) => x.item.fileId)) : null);
    }
    return answer;
  }
  changesSince(sub, since) {
    const { row, spec } = sub;
    if (!Number.isInteger(since) || since < row.floor || since > row.version || spec.sort || spec.limit)
      return null;
    if (row.stamped !== row.version)
      return null;
    const answer = { id: row.sub_id, version: row.version, since, items: [], removed: [] };
    if (sub.lenient) {
      answer.skipped = [...sub.skipped];
      answer.unread = this.unreadIn(sub, null);
    }
    if (since === row.version)
      return answer;
    let bytes = 0;
    for (const r of this.sql.all("SELECT item FROM sub_items WHERE device_id = ? AND sub_id = ? AND ver > ?", row.device_id, row.sub_id, since)) {
      bytes += r.item.length;
      if (bytes > PAGE_BYTES)
        return null;
      answer.items.push(JSON.parse(r.item));
    }
    answer.removed = this.sql.all("SELECT file_id FROM sub_removed WHERE device_id = ? AND sub_id = ? AND ver > ?", row.device_id, row.sub_id, since).map((r) => r.file_id);
    return answer;
  }
  touched(fileId) {
    this.freshBatch();
    const row = getFile(this.sql, fileId);
    for (const sub of this.all()) {
      if (this.isBaseOf(sub, fileId, row))
        this.recheckAll(sub);
      else
        this.check(sub, fileId, row);
    }
    const dependents = this.sql.all("SELECT DISTINCT device_id, sub_id, file_id FROM sub_deps WHERE dep_id = ? AND file_id != ?", fileId, fileId);
    for (const d of dependents) {
      const sub = this.load(d.device_id, d.sub_id);
      if (sub)
        this.check(sub, d.file_id, getFile(this.sql, d.file_id));
    }
  }
  tick() {
    this.freshBatch();
    const now = this.ports.now();
    for (const r of this.sql.all("SELECT * FROM subscriptions WHERE recheck_at IS NOT NULL AND recheck_at <= ?", now)) {
      const sub = this.load(r.device_id, r.sub_id);
      if (!sub)
        continue;
      const next = midnightAfter(now, sub.spec);
      this.sql.run("UPDATE subscriptions SET recheck_at = ? WHERE device_id = ? AND sub_id = ?", next, r.device_id, r.sub_id);
      sub.row.recheck_at = next;
      this.recheckAll(sub);
    }
  }
  recheckDevice(device) {
    this.freshBatch();
    for (const r of this.sql.all("SELECT * FROM subscriptions WHERE device_id = ?", device)) {
      const sub = this.load(r.device_id, r.sub_id);
      if (sub)
        this.recheckAll(sub);
    }
  }
  recheckAll(sub) {
    const ids = new Set([
      ...this.sql.all("SELECT file_id FROM sub_items WHERE device_id = ? AND sub_id = ?", sub.row.device_id, sub.row.sub_id).map((x) => x.file_id),
      ...this.sql.all("SELECT file_id FROM files WHERE deleted = 0").map((x) => x.file_id)
    ]);
    const was = this.wide;
    this.wide = true;
    try {
      for (const id of ids)
        this.check(sub, id, getFile(this.sql, id));
    } finally {
      this.wide = was;
    }
  }
  nextDue() {
    return this.sql.all("SELECT MIN(recheck_at) AS t FROM subscriptions")[0]?.t ?? null;
  }
  drain() {
    const out = [];
    let stale = false;
    for (const [k, change] of this.pending) {
      const device = k.slice(0, k.indexOf("\x00"));
      const stored = this.sql.all("SELECT version FROM subscriptions WHERE device_id = ? AND sub_id = ?", device, change.id)[0];
      if (!stored || stored.version !== change.version) {
        stale = true;
        continue;
      }
      out.push({ device, change });
    }
    this.pending.clear();
    if (stale) {
      this.compiled.clear();
      this.loaded = false;
    }
    return out;
  }
  check(sub, fileId, row) {
    const before = this.sql.all("SELECT sig FROM sub_items WHERE device_id = ? AND sub_id = ? AND file_id = ?", sub.row.device_id, sub.row.sub_id, fileId)[0];
    const found = row ? this.evaluate(sub, row) : null;
    const item = found?.item ?? null;
    if (!before && !item)
      return;
    if (before && found && before.sig === signature(found.item)) {
      this.setDeps(sub, fileId, found.via);
      return;
    }
    const windowBefore = sub.spec.limit ? this.window(sub) : null;
    if (found)
      this.store(sub, fileId, found.item, found.via);
    else {
      this.sql.run("DELETE FROM sub_items WHERE device_id = ? AND sub_id = ? AND file_id = ?", sub.row.device_id, sub.row.sub_id, fileId);
      this.setDeps(sub, fileId, []);
    }
    const change = this.change(sub);
    if (windowBefore) {
      const windowAfter = this.window(sub);
      const was = new Map(windowBefore.map((x) => [x.item.fileId, x.sig]));
      const is = new Map(windowAfter.map((x) => [x.item.fileId, x]));
      let any = false;
      for (const [id, x] of is) {
        if (!was.has(id))
          change.added.push(x.item), any = true;
        else if (was.get(id) !== x.sig)
          change.changed.push(x.item), any = true;
      }
      for (const id of was.keys())
        if (!is.has(id))
          change.removed.push(id), any = true;
      if (!any)
        return;
    } else if (item && !before)
      change.added.push(item);
    else if (item)
      change.changed.push(item);
    else
      change.removed.push(fileId);
    this.bump(sub);
    this.stampFile(sub, fileId, found !== null);
  }
  change(sub) {
    const k = key(sub.row.device_id, sub.row.sub_id);
    let c = this.pending.get(k);
    if (!c) {
      c = { id: sub.row.sub_id, version: sub.row.version, added: [], changed: [], removed: [] };
      this.pending.set(k, c);
    }
    return c;
  }
  bump(sub) {
    const unrecorded = sub.row.stamped !== sub.row.version;
    sub.row.version++;
    sub.row.stamped = sub.row.version;
    if (unrecorded) {
      sub.row.floor = sub.row.version;
      this.sql.run("DELETE FROM sub_removed WHERE device_id = ? AND sub_id = ?", sub.row.device_id, sub.row.sub_id);
    }
    this.sql.run("UPDATE subscriptions SET version = ?, stamped = ?, floor = ? WHERE device_id = ? AND sub_id = ?", sub.row.version, sub.row.version, sub.row.floor, sub.row.device_id, sub.row.sub_id);
    const c = this.change(sub);
    c.version = sub.row.version;
    const last = new Map;
    for (const i of c.changed)
      last.set(i.fileId, i);
    c.changed = [...last.values()].filter((i) => !c.added.some((a) => a.fileId === i.fileId));
    c.added = [...new Map(c.added.map((i) => [i.fileId, i])).values()];
    c.removed = [...new Set(c.removed)].filter((id) => !c.added.some((a) => a.fileId === id));
  }
  stampFile(sub, fileId, present) {
    const { device_id: device, sub_id: subId, version } = sub.row;
    if (present) {
      this.sql.run("UPDATE sub_items SET ver = ? WHERE device_id = ? AND sub_id = ? AND file_id = ?", version, device, subId, fileId);
      this.sql.run("DELETE FROM sub_removed WHERE device_id = ? AND sub_id = ? AND file_id = ?", device, subId, fileId);
      return;
    }
    this.sql.run("INSERT INTO sub_removed (device_id, sub_id, file_id, ver) VALUES (?, ?, ?, ?) ON CONFLICT (device_id, sub_id, file_id) DO UPDATE SET ver = excluded.ver", device, subId, fileId, version);
    const kept = this.sql.all("SELECT COUNT(*) AS n FROM sub_removed WHERE device_id = ? AND sub_id = ?", device, subId)[0].n;
    if (kept <= this.removedKeep)
      return;
    const cut = this.sql.all("SELECT ver FROM sub_removed WHERE device_id = ? AND sub_id = ? ORDER BY ver DESC LIMIT 1 OFFSET ?", device, subId, this.removedKeep)[0].ver;
    this.sql.run("DELETE FROM sub_removed WHERE device_id = ? AND sub_id = ? AND ver <= ?", device, subId, cut);
    sub.row.floor = Math.max(sub.row.floor, cut);
    this.sql.run("UPDATE subscriptions SET floor = ? WHERE device_id = ? AND sub_id = ?", sub.row.floor, device, subId);
  }
  evaluate(sub, row) {
    if (row.deleted)
      return null;
    if (this.ports.level(sub.row.person_id, row, sub.row.device_id) === "hidden")
      return null;
    const lenient = sub.lenient ? lenientFactsOf(row) : null;
    const facts = lenient ? lenient.facts : factsOf(row);
    if (!facts)
      return null;
    const now = this.ports.now();
    const path = this.ports.path?.(sub.row.person_id, row) ?? row.path;
    const ctx = { now, zoneOffset: offsetOf(sub.spec, now), ...sub.lenient ? this.lenientContext(sub) : {} };
    let read;
    const text = () => read ??= this.ports.text(row.file_id);
    const file = lenient ? this.lenientFileOf(row, path, lenient) : { path, facts, size: row.size, mtime: row.mtime };
    if (!this.matchFor(sub, file, ctx))
      return null;
    const formulas = formulaProps(sub.spec);
    const props = {};
    for (const p of sub.spec.props ?? []) {
      if (formulas.includes(p))
        continue;
      const found = propertyKey(facts.properties, p);
      if (found !== undefined)
        props[p] = facts.properties[found];
    }
    if (formulas.length) {
      const { values, unsure } = formulaValues(formulas.map((p) => p.slice(FORMULA.length)), file, ctx);
      for (const p of formulas)
        props[p] = values[p.slice(FORMULA.length)];
      this.noteSkipped(sub, unsure.map((name) => FORMULA + name));
    }
    const item = { fileId: row.file_id, path, mtime: row.mtime, props };
    if (sub.spec.text && row.kind === "note") {
      const ink = propIn(facts.properties, PROP.ink)?.value;
      const max = ink === true || ink === "true" ? INK_TEXT_MAX : SUB_TEXT_MAX;
      if (text().length <= max)
        item.text = text();
    }
    if (sub.spec.textHash && !sub.spec.text && row.kind === "note") {
      const hash = this.hashOf(row.file_id, text);
      if (hash !== null)
        item.textHash = hash;
    }
    const linked = this.ports.linked?.(sub.row.person_id, row, facts.properties, sub.spec.locationProps) ?? { place: null, via: [] };
    if (linked.place)
      item.linkedLocation = linked.place;
    return { item, via: linked.via };
  }
  freshBatch() {
    this.names = null;
    this.vaults.clear();
    this.formulas.clear();
    this.budgets.clear();
    this.hashes.clear();
    this.files.clear();
  }
  lenientFileOf(row, path, read) {
    const k = `${row.file_id}\x00${path}`;
    let file = this.files.get(k);
    if (!file)
      this.files.set(k, file = lenientFile(row, path, read, () => this.ports.text(row.file_id)));
    return file;
  }
  hashOf(fileId, text) {
    const known = this.hashes.get(fileId);
    if (known !== undefined)
      return known;
    const logged = this.sql.all("SELECT MAX(seq) AS seq FROM log WHERE file_id = ?", fileId)[0]?.seq ?? -1;
    let kept = this.loggedHashes.get(fileId);
    if (!kept || kept.logged !== logged || kept.max !== this.textHashMax) {
      const read = text();
      kept = { logged, max: this.textHashMax, hash: utf8Within(read, this.textHashMax) ? textHash(read) : null };
      if (this.loggedHashes.size >= TEXT_HASHES_KEPT)
        this.loggedHashes.clear();
      this.loggedHashes.set(fileId, kept);
    }
    this.hashes.set(fileId, kept.hash);
    return kept.hash;
  }
  lenientContext(sub) {
    const person = sub.row.person_id;
    const device = sub.row.device_id;
    let vault = this.vaults.get(key(device, person));
    if (!vault) {
      this.names ??= new VaultNames(this.sql);
      vault = new ReaderVault(this.sql, this.names, (row) => this.ports.level(person, row, device) !== "hidden", (row) => this.ports.path?.(person, row) ?? row.path, (fileId) => this.ports.text(fileId));
      this.vaults.set(key(device, person), vault);
    }
    const budget = key(person, this.wide ? "vault" : "file");
    let work = this.budgets.get(budget);
    if (!work) {
      work = new WorkBudget(this.wide ? this.batchWork : this.touchWork);
      this.budgets.set(budget, work);
    }
    const base = sub.spec.base ? vault.entry(sub.spec.base) : null;
    sub.baseId = base?.row.file_id ?? null;
    const ctx = { vault, offsetAt: sub.offsetAt, work };
    if (!base)
      return ctx;
    ctx.this = base.file;
    const known = `${base.row.file_id}\x00${base.row.hash}`;
    if (!this.formulas.has(known))
      this.formulas.set(known, formulasOf(base.row));
    ctx.formulas = this.formulas.get(known);
    return ctx;
  }
  isBaseOf(sub, fileId, row) {
    if (!sub.lenient || !sub.spec.base)
      return false;
    if (sub.baseId === fileId)
      return true;
    if (!row || row.deleted || (this.ports.path?.(sub.row.person_id, row) ?? row.path) !== sub.spec.base)
      return false;
    return this.ports.level(sub.row.person_id, row, sub.row.device_id) !== "hidden";
  }
  matchFor(sub, file, ctx) {
    if (!sub.lenient) {
      const m = matchesOrError(sub.ast, file, ctx);
      return m.ok && m.value;
    }
    const m = matchesLenient(sub.ast, file, ctx);
    this.noteSkipped(sub, m.thrown);
    return m.value;
  }
  noteSkipped(sub, sources) {
    const fresh = sources.filter((source) => !sub.skipped.includes(source));
    if (!fresh.length)
      return;
    sub.skipped = [...sub.skipped, ...new Set(fresh)];
    this.sql.run("UPDATE subscriptions SET skipped = ? WHERE device_id = ? AND sub_id = ?", JSON.stringify(sub.skipped), sub.row.device_id, sub.row.sub_id);
  }
  setDeps(sub, fileId, via) {
    const stored = this.sql.all("SELECT dep_id FROM sub_deps WHERE device_id = ? AND sub_id = ? AND file_id = ?", sub.row.device_id, sub.row.sub_id, fileId).map((r) => r.dep_id);
    const wanted = [...new Set(via)];
    if (stored.length === wanted.length && wanted.every((d) => stored.includes(d)))
      return;
    this.sql.run("DELETE FROM sub_deps WHERE device_id = ? AND sub_id = ? AND file_id = ?", sub.row.device_id, sub.row.sub_id, fileId);
    for (const dep of wanted)
      this.sql.run("INSERT INTO sub_deps (device_id, sub_id, file_id, dep_id) VALUES (?, ?, ?, ?)", sub.row.device_id, sub.row.sub_id, fileId, dep);
  }
  store(sub, fileId, item, via = []) {
    this.setDeps(sub, fileId, via);
    this.sql.run(`INSERT INTO sub_items (device_id, sub_id, file_id, sig, item) VALUES (?, ?, ?, ?, ?)
			 ON CONFLICT (device_id, sub_id, file_id) DO UPDATE SET sig = excluded.sig, item = excluded.item`, sub.row.device_id, sub.row.sub_id, fileId, signature(item), JSON.stringify(item));
  }
  unreadIn(sub, shown) {
    const rows = this.sql.all("SELECT f.* FROM sub_items s JOIN files f ON f.file_id = s.file_id WHERE s.device_id = ? AND s.sub_id = ?", sub.row.device_id, sub.row.sub_id);
    return rows.filter((row) => (!shown || shown.has(row.file_id)) && lenientFactsOf(row).unread).length;
  }
  window(sub) {
    const all = this.sql.all("SELECT sig, item FROM sub_items WHERE device_id = ? AND sub_id = ?", sub.row.device_id, sub.row.sub_id).map((r) => ({ sig: r.sig, item: JSON.parse(r.item), size: r.item.length }));
    const sort = sub.spec.sort;
    all.sort((a, b) => {
      if (sort) {
        const c = compareValues(sortValue(a.item, sort.prop), sortValue(b.item, sort.prop));
        if (c)
          return sort.desc ? -c : c;
      }
      return a.item.path.localeCompare(b.item.path);
    });
    return sub.spec.limit ? all.slice(0, sub.spec.limit) : all;
  }
  all() {
    if (!this.loaded) {
      for (const r of this.sql.all("SELECT * FROM subscriptions"))
        this.load(r.device_id, r.sub_id);
      this.loaded = true;
    }
    return [...this.compiled.values()];
  }
  load(device, subId) {
    const k = key(device, subId);
    const hit = this.compiled.get(k);
    if (hit)
      return hit;
    const row = this.sql.all("SELECT * FROM subscriptions WHERE device_id = ? AND sub_id = ?", device, subId)[0];
    if (!row)
      return null;
    const spec = JSON.parse(row.spec);
    const lenient = spec.lenient === true;
    const parsed = parseFilter(spec.filter, "subscription", { lenient });
    const ast = parsed.ok ? parsed.value : { expr: { k: "lit", v: false }, source: "false" };
    const skipped = lenient ? [...new Set([...skippedLeaves(ast), ...storedList(row.skipped)])] : [];
    const c = { row, spec, ast, lenient, skipped, offsetAt: offsetsOf(spec), baseId: null };
    this.compiled.set(k, c);
    return c;
  }
}
var key = (device, subId) => `${device}\x00${subId}`;
var signature = (item) => JSON.stringify([
  item.path,
  item.props,
  item.text ?? null,
  ...item.linkedLocation ? [item.linkedLocation] : [],
  ...item.textHash ? [{ textHash: item.textHash }] : []
]);
var FORMULA = "formula.";
function formulaProps(spec) {
  if (spec.lenient !== true || !spec.base)
    return [];
  return (spec.props ?? []).filter((p) => p.startsWith(FORMULA) && p.length > FORMULA.length);
}
function propertyKey(properties, name) {
  if (Object.hasOwn(properties, name))
    return name;
  const lower = name.toLowerCase();
  return Object.keys(properties).find((k) => k.toLowerCase() === lower);
}
function utf8Within(text, max) {
  if (text.length > max)
    return false;
  if (text.length * 3 <= max)
    return true;
  let bytes = 0;
  for (let i = 0;i < text.length && bytes <= max; i++) {
    const unit = text.charCodeAt(i);
    if (unit < 128)
      bytes += 1;
    else if (unit < 2048)
      bytes += 2;
    else if ((unit & 64512) === 55296 && (text.charCodeAt(i + 1) & 64512) === 56320)
      bytes += 4, i++;
    else
      bytes += 3;
  }
  return bytes <= max;
}
function storedList(text) {
  if (!text)
    return [];
  try {
    const list = JSON.parse(text);
    return Array.isArray(list) ? list.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function formulasOf(row) {
  const facts = storedBaseFacts(row);
  if (!facts)
    return;
  const formulas = facts.properties.formulas;
  if (formulas === undefined || formulas === null)
    return {};
  return typeof formulas === "object" && !Array.isArray(formulas) ? formulas : undefined;
}
function offsetsOf(spec) {
  const zone = spec.zone;
  const fixed = spec.zoneOffset ?? 0;
  if (!zone)
    return () => fixed;
  const known = new Map;
  return (instant) => {
    let offset = known.get(instant);
    if (offset === undefined) {
      if (known.size > 1e4)
        known.clear();
      offset = zoneOffsetAt(zone, instant) ?? fixed;
      known.set(instant, offset);
    }
    return offset;
  };
}
function sortValue(item, prop) {
  if (prop === "file.path")
    return item.path;
  if (prop === "file.mtime")
    return item.mtime;
  return item.props[prop];
}
function compareValues(a, b) {
  const missing = (v) => v === undefined || v === null || v === "";
  if (missing(a) || missing(b))
    return missing(a) === missing(b) ? 0 : missing(a) ? 1 : -1;
  if (typeof a === "number" && typeof b === "number")
    return a - b;
  return String(a).localeCompare(String(b));
}
function zoneOffsetAt(zone, at) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric"
    }).formatToParts(at);
    const n = (type) => Number(parts.find((p) => p.type === type)?.value);
    const local = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
    return Math.round((local - Math.floor(at / 1000) * 1000) / 60000);
  } catch {
    return null;
  }
}
var offsetOf = (spec, at) => spec.zone ? zoneOffsetAt(spec.zone, at) ?? 0 : spec.zoneOffset ?? 0;
function midnightAfter(now, spec) {
  let t = nextMidnight(now, offsetOf(spec, now));
  if (spec.zone) {
    for (let i = 0;i < 2; i++)
      t = nextMidnight(now, offsetOf(spec, t));
  }
  return t;
}
function nextMidnight(now, zoneOffset) {
  const day = 86400000;
  const local = now + zoneOffset * 60000;
  return Math.floor(local / day) * day + day - zoneOffset * 60000;
}

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/map.js
var create = () => new Map;
var copy = (m) => {
  const r = create();
  m.forEach((v, k) => {
    r.set(k, v);
  });
  return r;
};
var setIfUndefined = (map, key, createT) => {
  let set = map.get(key);
  if (set === undefined) {
    map.set(key, set = createT());
  }
  return set;
};
var map2 = (m, f) => {
  const res = [];
  for (const [key, value] of m) {
    res.push(f(value, key));
  }
  return res;
};
var any = (m, f) => {
  for (const [key, value] of m) {
    if (f(value, key)) {
      return true;
    }
  }
  return false;
};

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/set.js
var create2 = () => new Set;

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/array.js
var last = (arr) => arr[arr.length - 1];
var appendTo = (dest, src) => {
  for (let i = 0;i < src.length; i++) {
    dest.push(src[i]);
  }
};
var from = Array.from;
var every = (arr, f) => {
  for (let i = 0;i < arr.length; i++) {
    if (!f(arr[i], i, arr)) {
      return false;
    }
  }
  return true;
};
var some = (arr, f) => {
  for (let i = 0;i < arr.length; i++) {
    if (f(arr[i], i, arr)) {
      return true;
    }
  }
  return false;
};
var unfold = (len, f) => {
  const array = new Array(len);
  for (let i = 0;i < len; i++) {
    array[i] = f(i, array);
  }
  return array;
};
var isArray = Array.isArray;

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/observable.js
class ObservableV2 {
  constructor() {
    this._observers = create();
  }
  on(name, f) {
    setIfUndefined(this._observers, name, create2).add(f);
    return f;
  }
  once(name, f) {
    const _f = (...args) => {
      this.off(name, _f);
      f(...args);
    };
    this.on(name, _f);
  }
  off(name, f) {
    const observers = this._observers.get(name);
    if (observers !== undefined) {
      observers.delete(f);
      if (observers.size === 0) {
        this._observers.delete(name);
      }
    }
  }
  emit(name, args) {
    return from((this._observers.get(name) || create()).values()).forEach((f) => f(...args));
  }
  destroy() {
    this._observers = create();
  }
}

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/math.js
var floor = Math.floor;
var abs = Math.abs;
var min = (a, b) => a < b ? a : b;
var max = (a, b) => a > b ? a : b;
var isNegativeZero = (n) => n !== 0 ? n < 0 : 1 / n < 0;

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/binary.js
var BIT1 = 1;
var BIT2 = 2;
var BIT3 = 4;
var BIT4 = 8;
var BIT6 = 32;
var BIT7 = 64;
var BIT8 = 128;
var BIT18 = 1 << 17;
var BIT19 = 1 << 18;
var BIT20 = 1 << 19;
var BIT21 = 1 << 20;
var BIT22 = 1 << 21;
var BIT23 = 1 << 22;
var BIT24 = 1 << 23;
var BIT25 = 1 << 24;
var BIT26 = 1 << 25;
var BIT27 = 1 << 26;
var BIT28 = 1 << 27;
var BIT29 = 1 << 28;
var BIT30 = 1 << 29;
var BIT31 = 1 << 30;
var BIT32 = 1 << 31;
var BITS5 = 31;
var BITS6 = 63;
var BITS7 = 127;
var BITS17 = BIT18 - 1;
var BITS18 = BIT19 - 1;
var BITS19 = BIT20 - 1;
var BITS20 = BIT21 - 1;
var BITS21 = BIT22 - 1;
var BITS22 = BIT23 - 1;
var BITS23 = BIT24 - 1;
var BITS24 = BIT25 - 1;
var BITS25 = BIT26 - 1;
var BITS26 = BIT27 - 1;
var BITS27 = BIT28 - 1;
var BITS28 = BIT29 - 1;
var BITS29 = BIT30 - 1;
var BITS30 = BIT31 - 1;
var BITS31 = 2147483647;

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/number.js
var MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;
var MIN_SAFE_INTEGER = Number.MIN_SAFE_INTEGER;
var LOWEST_INT32 = 1 << 31;
var isInteger = Number.isInteger || ((num) => typeof num === "number" && isFinite(num) && floor(num) === num);

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/string.js
var fromCharCode = String.fromCharCode;
var fromCodePoint = String.fromCodePoint;
var MAX_UTF16_CHARACTER = fromCharCode(65535);
var toLowerCase = (s) => s.toLowerCase();
var trimLeftRegex = /^\s*/g;
var trimLeft = (s) => s.replace(trimLeftRegex, "");
var fromCamelCaseRegex = /([A-Z])/g;
var fromCamelCase = (s, separator) => trimLeft(s.replace(fromCamelCaseRegex, (match) => `${separator}${toLowerCase(match)}`));
var _encodeUtf8Polyfill = (str) => {
  const encodedString = unescape(encodeURIComponent(str));
  const len = encodedString.length;
  const buf = new Uint8Array(len);
  for (let i = 0;i < len; i++) {
    buf[i] = encodedString.codePointAt(i);
  }
  return buf;
};
var utf8TextEncoder = typeof TextEncoder !== "undefined" ? new TextEncoder : null;
var _encodeUtf8Native = (str) => utf8TextEncoder.encode(str);
var encodeUtf8 = utf8TextEncoder ? _encodeUtf8Native : _encodeUtf8Polyfill;
var utf8TextDecoder = typeof TextDecoder === "undefined" ? null : new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
if (utf8TextDecoder && utf8TextDecoder.decode(new Uint8Array).length === 1) {
  utf8TextDecoder = null;
}
var repeat2 = (source, n) => unfold(n, () => source).join("");

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/encoding.js
class Encoder {
  constructor() {
    this.cpos = 0;
    this.cbuf = new Uint8Array(100);
    this.bufs = [];
  }
}
var createEncoder = () => new Encoder;
var length = (encoder) => {
  let len = encoder.cpos;
  for (let i = 0;i < encoder.bufs.length; i++) {
    len += encoder.bufs[i].length;
  }
  return len;
};
var toUint8Array = (encoder) => {
  const uint8arr = new Uint8Array(length(encoder));
  let curPos = 0;
  for (let i = 0;i < encoder.bufs.length; i++) {
    const d = encoder.bufs[i];
    uint8arr.set(d, curPos);
    curPos += d.length;
  }
  uint8arr.set(new Uint8Array(encoder.cbuf.buffer, 0, encoder.cpos), curPos);
  return uint8arr;
};
var verifyLen = (encoder, len) => {
  const bufferLen = encoder.cbuf.length;
  if (bufferLen - encoder.cpos < len) {
    encoder.bufs.push(new Uint8Array(encoder.cbuf.buffer, 0, encoder.cpos));
    encoder.cbuf = new Uint8Array(max(bufferLen, len) * 2);
    encoder.cpos = 0;
  }
};
var write = (encoder, num) => {
  const bufferLen = encoder.cbuf.length;
  if (encoder.cpos === bufferLen) {
    encoder.bufs.push(encoder.cbuf);
    encoder.cbuf = new Uint8Array(bufferLen * 2);
    encoder.cpos = 0;
  }
  encoder.cbuf[encoder.cpos++] = num;
};
var writeUint8 = write;
var writeVarUint = (encoder, num) => {
  while (num > BITS7) {
    write(encoder, BIT8 | BITS7 & num);
    num = floor(num / 128);
  }
  write(encoder, BITS7 & num);
};
var writeVarInt = (encoder, num) => {
  const isNegative = isNegativeZero(num);
  if (isNegative) {
    num = -num;
  }
  write(encoder, (num > BITS6 ? BIT8 : 0) | (isNegative ? BIT7 : 0) | BITS6 & num);
  num = floor(num / 64);
  while (num > 0) {
    write(encoder, (num > BITS7 ? BIT8 : 0) | BITS7 & num);
    num = floor(num / 128);
  }
};
var _strBuffer = new Uint8Array(30000);
var _maxStrBSize = _strBuffer.length / 3;
var _writeVarStringNative = (encoder, str) => {
  if (str.length < _maxStrBSize) {
    const written = utf8TextEncoder.encodeInto(str, _strBuffer).written || 0;
    writeVarUint(encoder, written);
    for (let i = 0;i < written; i++) {
      write(encoder, _strBuffer[i]);
    }
  } else {
    writeVarUint8Array(encoder, encodeUtf8(str));
  }
};
var _writeVarStringPolyfill = (encoder, str) => {
  const encodedString = unescape(encodeURIComponent(str));
  const len = encodedString.length;
  writeVarUint(encoder, len);
  for (let i = 0;i < len; i++) {
    write(encoder, encodedString.codePointAt(i));
  }
};
var writeVarString = utf8TextEncoder && utf8TextEncoder.encodeInto ? _writeVarStringNative : _writeVarStringPolyfill;
var writeUint8Array = (encoder, uint8Array) => {
  const bufferLen = encoder.cbuf.length;
  const cpos = encoder.cpos;
  const leftCopyLen = min(bufferLen - cpos, uint8Array.length);
  const rightCopyLen = uint8Array.length - leftCopyLen;
  encoder.cbuf.set(uint8Array.subarray(0, leftCopyLen), cpos);
  encoder.cpos += leftCopyLen;
  if (rightCopyLen > 0) {
    encoder.bufs.push(encoder.cbuf);
    encoder.cbuf = new Uint8Array(max(bufferLen * 2, rightCopyLen));
    encoder.cbuf.set(uint8Array.subarray(leftCopyLen));
    encoder.cpos = rightCopyLen;
  }
};
var writeVarUint8Array = (encoder, uint8Array) => {
  writeVarUint(encoder, uint8Array.byteLength);
  writeUint8Array(encoder, uint8Array);
};
var writeOnDataView = (encoder, len) => {
  verifyLen(encoder, len);
  const dview = new DataView(encoder.cbuf.buffer, encoder.cpos, len);
  encoder.cpos += len;
  return dview;
};
var writeFloat32 = (encoder, num) => writeOnDataView(encoder, 4).setFloat32(0, num, false);
var writeFloat64 = (encoder, num) => writeOnDataView(encoder, 8).setFloat64(0, num, false);
var writeBigInt64 = (encoder, num) => writeOnDataView(encoder, 8).setBigInt64(0, num, false);
var floatTestBed = new DataView(new ArrayBuffer(4));
var isFloat32 = (num) => {
  floatTestBed.setFloat32(0, num);
  return floatTestBed.getFloat32(0) === num;
};
var writeAny = (encoder, data) => {
  switch (typeof data) {
    case "string":
      write(encoder, 119);
      writeVarString(encoder, data);
      break;
    case "number":
      if (isInteger(data) && abs(data) <= BITS31) {
        write(encoder, 125);
        writeVarInt(encoder, data);
      } else if (isFloat32(data)) {
        write(encoder, 124);
        writeFloat32(encoder, data);
      } else {
        write(encoder, 123);
        writeFloat64(encoder, data);
      }
      break;
    case "bigint":
      write(encoder, 122);
      writeBigInt64(encoder, data);
      break;
    case "object":
      if (data === null) {
        write(encoder, 126);
      } else if (isArray(data)) {
        write(encoder, 117);
        writeVarUint(encoder, data.length);
        for (let i = 0;i < data.length; i++) {
          writeAny(encoder, data[i]);
        }
      } else if (data instanceof Uint8Array) {
        write(encoder, 116);
        writeVarUint8Array(encoder, data);
      } else {
        write(encoder, 118);
        const keys = Object.keys(data);
        writeVarUint(encoder, keys.length);
        for (let i = 0;i < keys.length; i++) {
          const key = keys[i];
          writeVarString(encoder, key);
          writeAny(encoder, data[key]);
        }
      }
      break;
    case "boolean":
      write(encoder, data ? 120 : 121);
      break;
    default:
      write(encoder, 127);
  }
};

class RleEncoder extends Encoder {
  constructor(writer) {
    super();
    this.w = writer;
    this.s = null;
    this.count = 0;
  }
  write(v) {
    if (this.s === v) {
      this.count++;
    } else {
      if (this.count > 0) {
        writeVarUint(this, this.count - 1);
      }
      this.count = 1;
      this.w(this, v);
      this.s = v;
    }
  }
}
var flushUintOptRleEncoder = (encoder) => {
  if (encoder.count > 0) {
    writeVarInt(encoder.encoder, encoder.count === 1 ? encoder.s : -encoder.s);
    if (encoder.count > 1) {
      writeVarUint(encoder.encoder, encoder.count - 2);
    }
  }
};

class UintOptRleEncoder {
  constructor() {
    this.encoder = new Encoder;
    this.s = 0;
    this.count = 0;
  }
  write(v) {
    if (this.s === v) {
      this.count++;
    } else {
      flushUintOptRleEncoder(this);
      this.count = 1;
      this.s = v;
    }
  }
  toUint8Array() {
    flushUintOptRleEncoder(this);
    return toUint8Array(this.encoder);
  }
}
var flushIntDiffOptRleEncoder = (encoder) => {
  if (encoder.count > 0) {
    const encodedDiff = encoder.diff * 2 + (encoder.count === 1 ? 0 : 1);
    writeVarInt(encoder.encoder, encodedDiff);
    if (encoder.count > 1) {
      writeVarUint(encoder.encoder, encoder.count - 2);
    }
  }
};

class IntDiffOptRleEncoder {
  constructor() {
    this.encoder = new Encoder;
    this.s = 0;
    this.count = 0;
    this.diff = 0;
  }
  write(v) {
    if (this.diff === v - this.s) {
      this.s = v;
      this.count++;
    } else {
      flushIntDiffOptRleEncoder(this);
      this.count = 1;
      this.diff = v - this.s;
      this.s = v;
    }
  }
  toUint8Array() {
    flushIntDiffOptRleEncoder(this);
    return toUint8Array(this.encoder);
  }
}

class StringEncoder {
  constructor() {
    this.sarr = [];
    this.s = "";
    this.lensE = new UintOptRleEncoder;
  }
  write(string) {
    this.s += string;
    if (this.s.length > 19) {
      this.sarr.push(this.s);
      this.s = "";
    }
    this.lensE.write(string.length);
  }
  toUint8Array() {
    const encoder = new Encoder;
    this.sarr.push(this.s);
    this.s = "";
    writeVarString(encoder, this.sarr.join(""));
    writeUint8Array(encoder, this.lensE.toUint8Array());
    return toUint8Array(encoder);
  }
}

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/error.js
var create3 = (s) => new Error(s);
var methodUnimplemented = () => {
  throw create3("Method unimplemented");
};
var unexpectedCase = () => {
  throw create3("Unexpected case");
};

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/decoding.js
var errorUnexpectedEndOfArray = create3("Unexpected end of array");
var errorIntegerOutOfRange = create3("Integer out of Range");
var subarray = (arr, begin, len) => {
  if (begin < 0 || len < 0 || begin + len > arr.length) {
    throw errorUnexpectedEndOfArray;
  }
  return new Uint8Array(arr.buffer, arr.byteOffset + begin, len);
};
var subdataview = (arr, begin, len) => {
  if (begin < 0 || len < 0 || begin + len > arr.length) {
    throw errorUnexpectedEndOfArray;
  }
  return new DataView(arr.buffer, arr.byteOffset + begin, len);
};

class Decoder {
  constructor(uint8Array) {
    this.arr = uint8Array;
    this.pos = 0;
  }
}
var createDecoder = (uint8Array) => new Decoder(uint8Array);
var hasContent = (decoder) => decoder.pos !== decoder.arr.length;
var readUint8Array = (decoder, len) => {
  const view = subarray(decoder.arr, decoder.pos, len);
  decoder.pos += len;
  return view;
};
var readVarUint8Array = (decoder) => readUint8Array(decoder, readVarUint(decoder));
var readUint8 = (decoder) => decoder.arr[decoder.pos++];
var readVarUint = (decoder) => {
  let num = 0;
  let mult = 1;
  const len = decoder.arr.length;
  while (decoder.pos < len) {
    const r = decoder.arr[decoder.pos++];
    num = num + (r & BITS7) * mult;
    mult *= 128;
    if (r < BIT8) {
      return num;
    }
    if (num > MAX_SAFE_INTEGER) {
      throw errorIntegerOutOfRange;
    }
  }
  throw errorUnexpectedEndOfArray;
};
var readVarInt = (decoder) => {
  let r = decoder.arr[decoder.pos++];
  let num = r & BITS6;
  let mult = 64;
  const sign = (r & BIT7) > 0 ? -1 : 1;
  if ((r & BIT8) === 0) {
    return sign * num;
  }
  const len = decoder.arr.length;
  while (decoder.pos < len) {
    r = decoder.arr[decoder.pos++];
    num = num + (r & BITS7) * mult;
    mult *= 128;
    if (r < BIT8) {
      return sign * num;
    }
    if (num > MAX_SAFE_INTEGER) {
      throw errorIntegerOutOfRange;
    }
  }
  throw errorUnexpectedEndOfArray;
};
var _readVarStringPolyfill = (decoder) => {
  let remainingLen = readVarUint(decoder);
  if (remainingLen === 0) {
    return "";
  } else {
    let encodedString = String.fromCodePoint(readUint8(decoder));
    if (--remainingLen < 100) {
      while (remainingLen--) {
        encodedString += String.fromCodePoint(readUint8(decoder));
      }
    } else {
      while (remainingLen > 0) {
        const nextLen = remainingLen < 1e4 ? remainingLen : 1e4;
        const bytes = decoder.arr.subarray(decoder.pos, decoder.pos + nextLen);
        decoder.pos += nextLen;
        encodedString += String.fromCodePoint.apply(null, bytes);
        remainingLen -= nextLen;
      }
    }
    return decodeURIComponent(escape(encodedString));
  }
};
var _readVarStringNative = (decoder) => utf8TextDecoder.decode(readVarUint8Array(decoder));
var readVarString = utf8TextDecoder ? _readVarStringNative : _readVarStringPolyfill;
var readFromDataView = (decoder, len) => {
  const dv = subdataview(decoder.arr, decoder.pos, len);
  decoder.pos += len;
  return dv;
};
var readFloat32 = (decoder) => readFromDataView(decoder, 4).getFloat32(0, false);
var readFloat64 = (decoder) => readFromDataView(decoder, 8).getFloat64(0, false);
var readBigInt64 = (decoder) => readFromDataView(decoder, 8).getBigInt64(0, false);
var readAnyLookupTable = [
  (decoder) => {
    return;
  },
  (decoder) => null,
  readVarInt,
  readFloat32,
  readFloat64,
  readBigInt64,
  (decoder) => false,
  (decoder) => true,
  readVarString,
  (decoder) => {
    const len = readVarUint(decoder);
    const obj = {};
    for (let i = 0;i < len; i++) {
      const key = readVarString(decoder);
      obj[key] = readAny(decoder);
    }
    return obj;
  },
  (decoder) => {
    const len = readVarUint(decoder);
    const arr = [];
    for (let i = 0;i < len; i++) {
      arr.push(readAny(decoder));
    }
    return arr;
  },
  readVarUint8Array
];
var readAny = (decoder) => readAnyLookupTable[127 - readUint8(decoder)](decoder);

class RleDecoder extends Decoder {
  constructor(uint8Array, reader) {
    super(uint8Array);
    this.reader = reader;
    this.s = null;
    this.count = 0;
  }
  read() {
    if (this.count === 0) {
      this.s = this.reader(this);
      if (hasContent(this)) {
        this.count = readVarUint(this) + 1;
      } else {
        this.count = -1;
      }
    }
    this.count--;
    return this.s;
  }
}
class UintOptRleDecoder extends Decoder {
  constructor(uint8Array) {
    super(uint8Array);
    this.s = 0;
    this.count = 0;
  }
  read() {
    if (this.count === 0) {
      this.s = readVarInt(this);
      const isNegative = isNegativeZero(this.s);
      this.count = 1;
      if (isNegative) {
        this.s = -this.s;
        this.count = readVarUint(this) + 2;
      }
    }
    this.count--;
    return this.s;
  }
}
class IntDiffOptRleDecoder extends Decoder {
  constructor(uint8Array) {
    super(uint8Array);
    this.s = 0;
    this.count = 0;
    this.diff = 0;
  }
  read() {
    if (this.count === 0) {
      const diff = readVarInt(this);
      const hasCount = diff & 1;
      this.diff = floor(diff / 2);
      this.count = 1;
      if (hasCount) {
        this.count = readVarUint(this) + 2;
      }
    }
    this.s += this.diff;
    this.count--;
    return this.s;
  }
}

class StringDecoder {
  constructor(uint8Array) {
    this.decoder = new UintOptRleDecoder(uint8Array);
    this.str = readVarString(this.decoder);
    this.spos = 0;
  }
  read() {
    const end = this.spos + this.decoder.read();
    const res = this.str.slice(this.spos, end);
    this.spos = end;
    return res;
  }
}

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/webcrypto.js
var subtle = crypto.subtle;
var getRandomValues = crypto.getRandomValues.bind(crypto);

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/random.js
var uint32 = () => getRandomValues(new Uint32Array(1))[0];
var uuidv4Template = [1e7] + -1000 + -4000 + -8000 + -100000000000;
var uuidv4 = () => uuidv4Template.replace(/[018]/g, (c) => (c ^ uint32() & 15 >> c / 4).toString(16));

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/time.js
var getUnixTime = Date.now;

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/promise.js
var create4 = (f) => new Promise(f);
var all = Promise.all.bind(Promise);

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/conditions.js
var undefinedToNull = (v) => v === undefined ? null : v;

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/storage.js
class VarStoragePolyfill {
  constructor() {
    this.map = new Map;
  }
  setItem(key, newValue) {
    this.map.set(key, newValue);
  }
  getItem(key) {
    return this.map.get(key);
  }
}
var _localStorage = new VarStoragePolyfill;
var usePolyfill = true;
try {
  if (typeof window !== "undefined" && typeof localStorage !== "undefined" && localStorage) {
    _localStorage = localStorage;
    usePolyfill = false;
  }
} catch (e) {}
var varStorage = _localStorage;

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/trait/equality.js
var EqualityTraitSymbol = /* @__PURE__ */ Symbol("Equality");
var equals = (a, b) => a === b || !!a?.[EqualityTraitSymbol]?.(b) || false;

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/object.js
var isObject = (o) => typeof o === "object";
var assign = Object.assign;
var keys2 = Object.keys;
var forEach = (obj, f) => {
  for (const key in obj) {
    f(obj[key], key);
  }
};
var size = (obj) => keys2(obj).length;
var isEmpty2 = (obj) => {
  for (const _k in obj) {
    return false;
  }
  return true;
};
var every2 = (obj, f) => {
  for (const key in obj) {
    if (!f(obj[key], key)) {
      return false;
    }
  }
  return true;
};
var hasProperty = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
var equalFlat = (a, b) => a === b || size(a) === size(b) && every2(a, (val, key) => (val !== undefined || hasProperty(b, key)) && equals(b[key], val));
var freeze = Object.freeze;
var deepFreeze2 = (o) => {
  for (const key in o) {
    const c = o[key];
    if (typeof c === "object" || typeof c === "function") {
      deepFreeze2(o[key]);
    }
  }
  return freeze(o);
};

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/function.js
var callAll = (fs, args, i = 0) => {
  try {
    for (;i < fs.length; i++) {
      fs[i](...args);
    }
  } finally {
    if (i < fs.length) {
      callAll(fs, args, i + 1);
    }
  }
};
var id2 = (a) => a;
var equalityDeep = (a, b) => {
  if (a === b) {
    return true;
  }
  if (a == null || b == null || a.constructor !== b.constructor && (a.constructor || Object) !== (b.constructor || Object)) {
    return false;
  }
  if (a[EqualityTraitSymbol] != null) {
    return a[EqualityTraitSymbol](b);
  }
  switch (a.constructor) {
    case ArrayBuffer:
      a = new Uint8Array(a);
      b = new Uint8Array(b);
    case Uint8Array: {
      if (a.byteLength !== b.byteLength) {
        return false;
      }
      for (let i = 0;i < a.length; i++) {
        if (a[i] !== b[i]) {
          return false;
        }
      }
      break;
    }
    case Set: {
      if (a.size !== b.size) {
        return false;
      }
      for (const value of a) {
        if (!b.has(value)) {
          return false;
        }
      }
      break;
    }
    case Map: {
      if (a.size !== b.size) {
        return false;
      }
      for (const key of a.keys()) {
        if (!b.has(key) || !equalityDeep(a.get(key), b.get(key))) {
          return false;
        }
      }
      break;
    }
    case undefined:
    case Object:
      if (size(a) !== size(b)) {
        return false;
      }
      for (const key in a) {
        if (!hasProperty(a, key) || !equalityDeep(a[key], b[key])) {
          return false;
        }
      }
      break;
    case Array:
      if (a.length !== b.length) {
        return false;
      }
      for (let i = 0;i < a.length; i++) {
        if (!equalityDeep(a[i], b[i])) {
          return false;
        }
      }
      break;
    default:
      return false;
  }
  return true;
};
var isOneOf = (value, options) => options.includes(value);

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/environment.js
var isNode2 = typeof process !== "undefined" && process.release && /node|io\.js/.test(process.release.name) && Object.prototype.toString.call(typeof process !== "undefined" ? process : 0) === "[object process]";
var isMac = typeof navigator !== "undefined" ? /Mac/.test(navigator.platform) : false;
var params;
var args = [];
var computeParams = () => {
  if (params === undefined) {
    if (isNode2) {
      params = create();
      const pargs = process.argv;
      let currParamName = null;
      for (let i = 0;i < pargs.length; i++) {
        const parg = pargs[i];
        if (parg[0] === "-") {
          if (currParamName !== null) {
            params.set(currParamName, "");
          }
          currParamName = parg;
        } else {
          if (currParamName !== null) {
            params.set(currParamName, parg);
            currParamName = null;
          } else {
            args.push(parg);
          }
        }
      }
      if (currParamName !== null) {
        params.set(currParamName, "");
      }
    } else if (typeof location === "object") {
      params = create();
      (location.search || "?").slice(1).split("&").forEach((kv) => {
        if (kv.length !== 0) {
          const [key, value] = kv.split("=");
          params.set(`--${fromCamelCase(key, "-")}`, value);
          params.set(`-${fromCamelCase(key, "-")}`, value);
        }
      });
    } else {
      params = create();
    }
  }
  return params;
};
var hasParam = (name) => computeParams().has(name);
var getVariable = (name) => isNode2 ? undefinedToNull(process.env[name.toUpperCase().replaceAll("-", "_")]) : undefinedToNull(varStorage.getItem(name));
var hasConf = (name) => hasParam("--" + name) || getVariable(name) !== null;
var production = hasConf("production");
var forceColor = isNode2 && isOneOf(process.env.FORCE_COLOR, ["true", "1", "2"]);
var supportsColor = forceColor || !hasParam("--no-colors") && !hasConf("no-color") && (!isNode2 || process.stdout.isTTY) && (!isNode2 || hasParam("--color") || getVariable("COLORTERM") !== null || (getVariable("TERM") || "").includes("color"));

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/buffer.js
var createUint8ArrayFromLen = (len) => new Uint8Array(len);
var copyUint8Array = (uint8Array) => {
  const newBuf = createUint8ArrayFromLen(uint8Array.byteLength);
  newBuf.set(uint8Array);
  return newBuf;
};

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/pair.js
class Pair2 {
  constructor(left, right) {
    this.left = left;
    this.right = right;
  }
}
var create5 = (left, right) => new Pair2(left, right);

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/prng.js
var bool2 = (gen) => gen.next() >= 0.5;
var int53 = (gen, min, max) => floor(gen.next() * (max + 1 - min) + min);
var int32 = (gen, min, max) => floor(gen.next() * (max + 1 - min) + min);
var int31 = (gen, min, max) => int32(gen, min, max);
var letter = (gen) => fromCharCode(int31(gen, 97, 122));
var word = (gen, minLen = 0, maxLen = 20) => {
  const len = int31(gen, minLen, maxLen);
  let str = "";
  for (let i = 0;i < len; i++) {
    str += letter(gen);
  }
  return str;
};
var oneOf = (gen, array) => array[int31(gen, 0, array.length - 1)];

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/schema.js
var schemaSymbol = /* @__PURE__ */ Symbol("0schema");

class ValidationError {
  constructor() {
    this._rerrs = [];
  }
  extend(path, expected, has, message = null) {
    this._rerrs.push({ path, expected, has, message });
  }
  toString() {
    const s = [];
    for (let i = this._rerrs.length - 1;i > 0; i--) {
      const r = this._rerrs[i];
      s.push(repeat2(" ", (this._rerrs.length - i) * 2) + `${r.path != null ? `[${r.path}] ` : ""}${r.has} doesn't match ${r.expected}. ${r.message}`);
    }
    return s.join(`
`);
  }
}
var shapeExtends = (a, b) => {
  if (a === b)
    return true;
  if (a == null || b == null || a.constructor !== b.constructor)
    return false;
  if (a[EqualityTraitSymbol])
    return equals(a, b);
  if (isArray(a)) {
    return every(a, (aitem) => some(b, (bitem) => shapeExtends(aitem, bitem)));
  } else if (isObject(a)) {
    return every2(a, (aitem, akey) => shapeExtends(aitem, b[akey]));
  }
  return false;
};

class Schema2 {
  static _dilutes = false;
  extends(other) {
    let [a, b] = [this.shape, other.shape];
    if (this.constructor._dilutes)
      [b, a] = [a, b];
    return shapeExtends(a, b);
  }
  equals(other) {
    return this.constructor === other.constructor && equalityDeep(this.shape, other.shape);
  }
  [schemaSymbol]() {
    return true;
  }
  [EqualityTraitSymbol](other) {
    return this.equals(other);
  }
  validate(o) {
    return this.check(o);
  }
  check(_o, _err) {
    methodUnimplemented();
  }
  get nullable() {
    return $union(this, $null);
  }
  get optional() {
    return new $Optional(this);
  }
  cast(o) {
    assert(o, this);
    return o;
  }
  expect(o) {
    assert(o, this);
    return o;
  }
}

class $ConstructedBy extends Schema2 {
  constructor(c, check) {
    super();
    this.shape = c;
    this._c = check;
  }
  check(o, err = undefined) {
    const c = o?.constructor === this.shape && (this._c == null || this._c(o));
    !c && err?.extend(null, this.shape.name, o?.constructor.name, o?.constructor !== this.shape ? "Constructor match failed" : "Check failed");
    return c;
  }
}
var $constructedBy = (c, check = null) => new $ConstructedBy(c, check);
var $$constructedBy = $constructedBy($ConstructedBy);

class $Custom extends Schema2 {
  constructor(check) {
    super();
    this.shape = check;
  }
  check(o, err) {
    const c = this.shape(o);
    !c && err?.extend(null, "custom prop", o?.constructor.name, "failed to check custom prop");
    return c;
  }
}
var $custom = (check) => new $Custom(check);
var $$custom = $constructedBy($Custom);

class $Literal extends Schema2 {
  constructor(literals) {
    super();
    this.shape = literals;
  }
  check(o, err) {
    const c = this.shape.some((a) => a === o);
    !c && err?.extend(null, this.shape.join(" | "), o.toString());
    return c;
  }
}
var $literal = (...literals) => new $Literal(literals);
var $$literal = $constructedBy($Literal);
var _regexEscape = RegExp.escape || ((str) => str.replace(/[().|&,$^[\]]/g, (s) => "\\" + s));
var _schemaStringTemplateToRegex = (s) => {
  if ($string.check(s)) {
    return [_regexEscape(s)];
  }
  if ($$literal.check(s)) {
    return s.shape.map((v) => v + "");
  }
  if ($$number.check(s)) {
    return ["[+-]?\\d+.?\\d*"];
  }
  if ($$string.check(s)) {
    return [".*"];
  }
  if ($$union.check(s)) {
    return s.shape.map(_schemaStringTemplateToRegex).flat(1);
  }
  unexpectedCase();
};

class $StringTemplate extends Schema2 {
  constructor(shape) {
    super();
    this.shape = shape;
    this._r = new RegExp("^" + shape.map(_schemaStringTemplateToRegex).map((opts) => `(${opts.join("|")})`).join("") + "$");
  }
  check(o, err) {
    const c = this._r.exec(o) != null;
    !c && err?.extend(null, this._r.toString(), o.toString(), "String doesn't match string template.");
    return c;
  }
}
var $$stringTemplate = $constructedBy($StringTemplate);
var isOptionalSymbol = /* @__PURE__ */ Symbol("optional");

class $Optional extends Schema2 {
  constructor(shape) {
    super();
    this.shape = shape;
  }
  check(o, err) {
    const c = o === undefined || this.shape.check(o);
    !c && err?.extend(null, "undefined (optional)", "()");
    return c;
  }
  get [isOptionalSymbol]() {
    return true;
  }
}
var $$optional = $constructedBy($Optional);

class $Never extends Schema2 {
  check(_o, err) {
    err?.extend(null, "never", typeof _o);
    return false;
  }
}
var $never = new $Never;
var $$never = $constructedBy($Never);

class $Object extends Schema2 {
  constructor(shape, partial = false) {
    super();
    this.shape = shape;
    this._isPartial = partial;
  }
  static _dilutes = true;
  get partial() {
    return new $Object(this.shape, true);
  }
  check(o, err) {
    if (o == null) {
      err?.extend(null, "object", "null");
      return false;
    }
    return every2(this.shape, (vv, vk) => {
      const c = this._isPartial && !hasProperty(o, vk) || vv.check(o[vk], err);
      !c && err?.extend(vk.toString(), vv.toString(), typeof o[vk], "Object property does not match");
      return c;
    });
  }
}
var $object = (def) => new $Object(def);
var $$object = $constructedBy($Object);
var $objectAny = $custom((o) => o != null && (o.constructor === Object || o.constructor == null));

class $Record extends Schema2 {
  constructor(keys, values) {
    super();
    this.shape = {
      keys,
      values
    };
  }
  check(o, err) {
    return o != null && every2(o, (vv, vk) => {
      const ck = this.shape.keys.check(vk, err);
      !ck && err?.extend(vk + "", "Record", typeof o, ck ? "Key doesn't match schema" : "Value doesn't match value");
      return ck && this.shape.values.check(vv, err);
    });
  }
}
var $record = (keys, values) => new $Record(keys, values);
var $$record = $constructedBy($Record);

class $Tuple extends Schema2 {
  constructor(shape) {
    super();
    this.shape = shape;
  }
  check(o, err) {
    return o != null && every2(this.shape, (vv, vk) => {
      const c = vv.check(o[vk], err);
      !c && err?.extend(vk.toString(), "Tuple", typeof vv);
      return c;
    });
  }
}
var $tuple = (...def) => new $Tuple(def);
var $$tuple = $constructedBy($Tuple);

class $Array extends Schema2 {
  constructor(v) {
    super();
    this.shape = v.length === 1 ? v[0] : new $Union(v);
  }
  check(o, err) {
    const c = isArray(o) && every(o, (oi) => this.shape.check(oi));
    !c && err?.extend(null, "Array", "");
    return c;
  }
}
var $array = (...def) => new $Array(def);
var $$array = $constructedBy($Array);
var $arrayAny = $custom((o) => isArray(o));

class $InstanceOf extends Schema2 {
  constructor(constructor, check) {
    super();
    this.shape = constructor;
    this._c = check;
  }
  check(o, err) {
    const c = o instanceof this.shape && (this._c == null || this._c(o));
    !c && err?.extend(null, this.shape.name, o?.constructor.name);
    return c;
  }
}
var $instanceOf = (c, check = null) => new $InstanceOf(c, check);
var $$instanceOf = $constructedBy($InstanceOf);
var $$schema = $instanceOf(Schema2);

class $Lambda extends Schema2 {
  constructor(args) {
    super();
    this.len = args.length - 1;
    this.args = $tuple(...args.slice(-1));
    this.res = args[this.len];
  }
  check(f, err) {
    const c = f.constructor === Function && f.length <= this.len;
    !c && err?.extend(null, "function", typeof f);
    return c;
  }
}
var $$lambda = $constructedBy($Lambda);
var $function = $custom((o) => typeof o === "function");

class $Intersection extends Schema2 {
  constructor(v) {
    super();
    this.shape = v;
  }
  check(o, err) {
    const c = every(this.shape, (check) => check.check(o, err));
    !c && err?.extend(null, "Intersectinon", typeof o);
    return c;
  }
}
var $$intersect = $constructedBy($Intersection, (o) => o.shape.length > 0);

class $Union extends Schema2 {
  static _dilutes = true;
  constructor(v) {
    super();
    this.shape = v;
  }
  check(o, err) {
    const c = some(this.shape, (vv) => vv.check(o, err));
    err?.extend(null, "Union", typeof o);
    return c;
  }
}
var $union = (...schemas) => schemas.findIndex(($s) => $$union.check($s)) >= 0 ? $union(...schemas.map(($s) => $($s)).map(($s) => $$union.check($s) ? $s.shape : [$s]).flat(1)) : schemas.length === 1 ? schemas[0] : new $Union(schemas);
var $$union = $constructedBy($Union);
var _t = () => true;
var $any = $custom(_t);
var $$any = $constructedBy($Custom, (o) => o.shape === _t);
var $bigint = $custom((o) => typeof o === "bigint");
var $$bigint = $custom((o) => o === $bigint);
var $symbol = $custom((o) => typeof o === "symbol");
var $$symbol = $custom((o) => o === $symbol);
var $number = $custom((o) => typeof o === "number");
var $$number = $custom((o) => o === $number);
var $string = $custom((o) => typeof o === "string");
var $$string = $custom((o) => o === $string);
var $boolean = $custom((o) => typeof o === "boolean");
var $$boolean = $custom((o) => o === $boolean);
var $undefined = $literal(undefined);
var $$undefined = $constructedBy($Literal, (o) => o.shape.length === 1 && o.shape[0] === undefined);
var $void = $literal(undefined);
var $null = $literal(null);
var $$null = $constructedBy($Literal, (o) => o.shape.length === 1 && o.shape[0] === null);
var $uint8Array = $constructedBy(Uint8Array);
var $$uint8Array = $constructedBy($ConstructedBy, (o) => o.shape === Uint8Array);
var $primitive = $union($number, $string, $null, $undefined, $bigint, $boolean, $symbol);
var $json = (() => {
  const $jsonArr = $array($any);
  const $jsonRecord = $record($string, $any);
  const $json = $union($number, $string, $null, $boolean, $jsonArr, $jsonRecord);
  $jsonArr.shape = $json;
  $jsonRecord.shape.values = $json;
  return $json;
})();
var $ = (o) => {
  if ($$schema.check(o)) {
    return o;
  } else if ($objectAny.check(o)) {
    const o2 = {};
    for (const k in o) {
      o2[k] = $(o[k]);
    }
    return $object(o2);
  } else if ($arrayAny.check(o)) {
    return $union(...o.map($));
  } else if ($primitive.check(o)) {
    return $literal(o);
  } else if ($function.check(o)) {
    return $constructedBy(o);
  }
  unexpectedCase();
};
var assert = production ? () => {} : (o, schema) => {
  const err = new ValidationError;
  if (!schema.check(o, err)) {
    throw create3(`Expected value to be of type ${schema.constructor.name}.
${err.toString()}`);
  }
};

class PatternMatcher {
  constructor($state) {
    this.patterns = [];
    this.$state = $state;
  }
  if(pattern, handler) {
    this.patterns.push({ if: $(pattern), h: handler });
    return this;
  }
  else(h) {
    return this.if($any, h);
  }
  done() {
    return (o, s) => {
      for (let i = 0;i < this.patterns.length; i++) {
        const p = this.patterns[i];
        if (p.if.check(o)) {
          return p.h(o, s);
        }
      }
      throw create3("Unhandled pattern");
    };
  }
}
var match = (state) => new PatternMatcher(state);
var _random = match($any).if($$number, (_o, gen) => int53(gen, MIN_SAFE_INTEGER, MAX_SAFE_INTEGER)).if($$string, (_o, gen) => word(gen)).if($$boolean, (_o, gen) => bool2(gen)).if($$bigint, (_o, gen) => BigInt(int53(gen, MIN_SAFE_INTEGER, MAX_SAFE_INTEGER))).if($$union, (o, gen) => random(gen, oneOf(gen, o.shape))).if($$object, (o, gen) => {
  const res = {};
  for (const k in o.shape) {
    let prop = o.shape[k];
    if ($$optional.check(prop)) {
      if (bool2(gen)) {
        continue;
      }
      prop = prop.shape;
    }
    res[k] = _random(prop, gen);
  }
  return res;
}).if($$array, (o, gen) => {
  const arr = [];
  const n = int32(gen, 0, 42);
  for (let i = 0;i < n; i++) {
    arr.push(random(gen, o.shape));
  }
  return arr;
}).if($$literal, (o, gen) => {
  return oneOf(gen, o.shape);
}).if($$null, (o, gen) => {
  return null;
}).if($$lambda, (o, gen) => {
  const res = random(gen, o.res);
  return () => res;
}).if($$any, (o, gen) => random(gen, oneOf(gen, [
  $number,
  $string,
  $null,
  $undefined,
  $bigint,
  $boolean,
  $array($number),
  $record($union("a", "b", "c"), $number)
]))).if($$record, (o, gen) => {
  const res = {};
  const keysN = int53(gen, 0, 3);
  for (let i = 0;i < keysN; i++) {
    const key = random(gen, o.shape.keys);
    const val = random(gen, o.shape.values);
    res[key] = val;
  }
  return res;
}).done();
var random = (gen, schema) => _random($(schema), gen);

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/dom.js
var doc = typeof document !== "undefined" ? document : {};
var $fragment = $custom((el) => el.nodeType === DOCUMENT_FRAGMENT_NODE);
var domParser = typeof DOMParser !== "undefined" ? new DOMParser : null;
var $element = $custom((el) => el.nodeType === ELEMENT_NODE);
var $text = $custom((el) => el.nodeType === TEXT_NODE);
var mapToStyleString = (m) => map2(m, (value, key) => `${key}:${value};`).join("");
var ELEMENT_NODE = doc.ELEMENT_NODE;
var TEXT_NODE = doc.TEXT_NODE;
var CDATA_SECTION_NODE = doc.CDATA_SECTION_NODE;
var COMMENT_NODE = doc.COMMENT_NODE;
var DOCUMENT_NODE = doc.DOCUMENT_NODE;
var DOCUMENT_TYPE_NODE = doc.DOCUMENT_TYPE_NODE;
var DOCUMENT_FRAGMENT_NODE = doc.DOCUMENT_FRAGMENT_NODE;
var $node = $custom((el) => el.nodeType === DOCUMENT_NODE);

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/symbol.js
var create6 = Symbol;

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/logging.common.js
var BOLD = create6();
var UNBOLD = create6();
var BLUE = create6();
var GREY = create6();
var GREEN = create6();
var RED = create6();
var PURPLE = create6();
var ORANGE = create6();
var UNCOLOR = create6();
var computeNoColorLoggingArgs = (args) => {
  if (args.length === 1 && args[0]?.constructor === Function) {
    args = args[0]();
  }
  const strBuilder = [];
  const logArgs = [];
  let i = 0;
  for (;i < args.length; i++) {
    const arg = args[i];
    if (arg === undefined) {
      break;
    } else if (arg.constructor === String || arg.constructor === Number) {
      strBuilder.push(arg);
    } else if (arg.constructor === Object) {
      break;
    }
  }
  if (i > 0) {
    logArgs.push(strBuilder.join(""));
  }
  for (;i < args.length; i++) {
    const arg = args[i];
    if (!(arg instanceof Symbol)) {
      logArgs.push(arg);
    }
  }
  return logArgs;
};
var lastLoggingTime = getUnixTime();

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/logging.js
var _browserStyleMap = {
  [BOLD]: create5("font-weight", "bold"),
  [UNBOLD]: create5("font-weight", "normal"),
  [BLUE]: create5("color", "blue"),
  [GREEN]: create5("color", "green"),
  [GREY]: create5("color", "grey"),
  [RED]: create5("color", "red"),
  [PURPLE]: create5("color", "purple"),
  [ORANGE]: create5("color", "orange"),
  [UNCOLOR]: create5("color", "black")
};
var computeBrowserLoggingArgs = (args) => {
  if (args.length === 1 && args[0]?.constructor === Function) {
    args = args[0]();
  }
  const strBuilder = [];
  const styles = [];
  const currentStyle = create();
  let logArgs = [];
  let i = 0;
  for (;i < args.length; i++) {
    const arg = args[i];
    const style = _browserStyleMap[arg];
    if (style !== undefined) {
      currentStyle.set(style.left, style.right);
    } else {
      if (arg === undefined) {
        break;
      }
      if (arg.constructor === String || arg.constructor === Number) {
        const style = mapToStyleString(currentStyle);
        if (i > 0 || style.length > 0) {
          strBuilder.push("%c" + arg);
          styles.push(style);
        } else {
          strBuilder.push(arg);
        }
      } else {
        break;
      }
    }
  }
  if (i > 0) {
    logArgs = styles;
    logArgs.unshift(strBuilder.join(""));
  }
  for (;i < args.length; i++) {
    const arg = args[i];
    if (!(arg instanceof Symbol)) {
      logArgs.push(arg);
    }
  }
  return logArgs;
};
var computeLoggingArgs = supportsColor ? computeBrowserLoggingArgs : computeNoColorLoggingArgs;
var print = (...args) => {
  console.log(...computeLoggingArgs(args));
  vconsoles.forEach((vc) => vc.print(args));
};
var warn2 = (...args) => {
  console.warn(...computeLoggingArgs(args));
  args.unshift(ORANGE);
  vconsoles.forEach((vc) => vc.print(args));
};
var vconsoles = create2();

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/iterator.js
var createIterator = (next) => ({
  [Symbol.iterator]() {
    return this;
  },
  next
});
var iteratorFilter = (iterator, filter) => createIterator(() => {
  let res;
  do {
    res = iterator.next();
  } while (!res.done && !filter(res.value));
  return res;
});
var iteratorMap = (iterator, fmap) => createIterator(() => {
  const { done, value } = iterator.next();
  return { done, value: done ? undefined : fmap(value) };
});

// ../node_modules/.bun/yjs@13.6.33/node_modules/yjs/dist/yjs.mjs
class DeleteItem {
  constructor(clock, len) {
    this.clock = clock;
    this.len = len;
  }
}

class DeleteSet {
  constructor() {
    this.clients = new Map;
  }
}
var iterateDeletedStructs = (transaction, ds, f) => ds.clients.forEach((deletes, clientid) => {
  const structs = transaction.doc.store.clients.get(clientid);
  if (structs != null) {
    const lastStruct = structs[structs.length - 1];
    const clockState = lastStruct.id.clock + lastStruct.length;
    for (let i = 0, del = deletes[i];i < deletes.length && del.clock < clockState; del = deletes[++i]) {
      iterateStructs(transaction, structs, del.clock, del.len, f);
    }
  }
});
var findIndexDS = (dis, clock) => {
  let left = 0;
  let right = dis.length - 1;
  while (left <= right) {
    const midindex = floor((left + right) / 2);
    const mid = dis[midindex];
    const midclock = mid.clock;
    if (midclock <= clock) {
      if (clock < midclock + mid.len) {
        return midindex;
      }
      left = midindex + 1;
    } else {
      right = midindex - 1;
    }
  }
  return null;
};
var isDeleted = (ds, id) => {
  const dis = ds.clients.get(id.client);
  return dis !== undefined && findIndexDS(dis, id.clock) !== null;
};
var sortAndMergeDeleteSet = (ds) => {
  ds.clients.forEach((dels) => {
    dels.sort((a, b) => a.clock - b.clock);
    let i, j;
    for (i = 1, j = 1;i < dels.length; i++) {
      const left = dels[j - 1];
      const right = dels[i];
      if (left.clock + left.len >= right.clock) {
        dels[j - 1] = new DeleteItem(left.clock, max(left.len, right.clock + right.len - left.clock));
      } else {
        if (j < i) {
          dels[j] = right;
        }
        j++;
      }
    }
    dels.length = j;
  });
};
var mergeDeleteSets = (dss) => {
  const merged = new DeleteSet;
  for (let dssI = 0;dssI < dss.length; dssI++) {
    dss[dssI].clients.forEach((delsLeft, client) => {
      if (!merged.clients.has(client)) {
        const dels = delsLeft.slice();
        for (let i = dssI + 1;i < dss.length; i++) {
          appendTo(dels, dss[i].clients.get(client) || []);
        }
        merged.clients.set(client, dels);
      }
    });
  }
  sortAndMergeDeleteSet(merged);
  return merged;
};
var addToDeleteSet = (ds, client, clock, length) => {
  setIfUndefined(ds.clients, client, () => []).push(new DeleteItem(clock, length));
};
var createDeleteSet = () => new DeleteSet;
var createDeleteSetFromStructStore = (ss) => {
  const ds = createDeleteSet();
  ss.clients.forEach((structs, client) => {
    const dsitems = [];
    for (let i = 0;i < structs.length; i++) {
      const struct = structs[i];
      if (struct.deleted) {
        const clock = struct.id.clock;
        let len = struct.length;
        if (i + 1 < structs.length) {
          for (let next = structs[i + 1];i + 1 < structs.length && next.deleted; next = structs[++i + 1]) {
            len += next.length;
          }
        }
        dsitems.push(new DeleteItem(clock, len));
      }
    }
    if (dsitems.length > 0) {
      ds.clients.set(client, dsitems);
    }
  });
  return ds;
};
var writeDeleteSet = (encoder, ds) => {
  writeVarUint(encoder.restEncoder, ds.clients.size);
  from(ds.clients.entries()).sort((a, b) => b[0] - a[0]).forEach(([client, dsitems]) => {
    encoder.resetDsCurVal();
    writeVarUint(encoder.restEncoder, client);
    const len = dsitems.length;
    writeVarUint(encoder.restEncoder, len);
    for (let i = 0;i < len; i++) {
      const item = dsitems[i];
      encoder.writeDsClock(item.clock);
      encoder.writeDsLen(item.len);
    }
  });
};
var readDeleteSet = (decoder) => {
  const ds = new DeleteSet;
  const numClients = readVarUint(decoder.restDecoder);
  for (let i = 0;i < numClients; i++) {
    decoder.resetDsCurVal();
    const client = readVarUint(decoder.restDecoder);
    const numberOfDeletes = readVarUint(decoder.restDecoder);
    if (numberOfDeletes > 0) {
      const dsField = setIfUndefined(ds.clients, client, () => []);
      for (let i = 0;i < numberOfDeletes; i++) {
        dsField.push(new DeleteItem(decoder.readDsClock(), decoder.readDsLen()));
      }
    }
  }
  return ds;
};
var readAndApplyDeleteSet = (decoder, transaction, store) => {
  const unappliedDS = new DeleteSet;
  const numClients = readVarUint(decoder.restDecoder);
  for (let i = 0;i < numClients; i++) {
    decoder.resetDsCurVal();
    const client = readVarUint(decoder.restDecoder);
    const numberOfDeletes = readVarUint(decoder.restDecoder);
    const structs = store.clients.get(client) || [];
    const state = getState(store, client);
    for (let i = 0;i < numberOfDeletes; i++) {
      const clock = decoder.readDsClock();
      const clockEnd = clock + decoder.readDsLen();
      if (clock < state) {
        if (state < clockEnd) {
          addToDeleteSet(unappliedDS, client, state, clockEnd - state);
        }
        let index = findIndexSS(structs, clock);
        let struct = structs[index];
        if (!struct.deleted && struct.id.clock < clock) {
          structs.splice(index + 1, 0, splitItem(transaction, struct, clock - struct.id.clock));
          index++;
        }
        while (index < structs.length) {
          struct = structs[index++];
          if (struct.id.clock < clockEnd) {
            if (!struct.deleted) {
              if (clockEnd < struct.id.clock + struct.length) {
                structs.splice(index, 0, splitItem(transaction, struct, clockEnd - struct.id.clock));
              }
              struct.delete(transaction);
            }
          } else {
            break;
          }
        }
      } else {
        addToDeleteSet(unappliedDS, client, clock, clockEnd - clock);
      }
    }
  }
  if (unappliedDS.clients.size > 0) {
    const ds = new UpdateEncoderV2;
    writeVarUint(ds.restEncoder, 0);
    writeDeleteSet(ds, unappliedDS);
    return ds.toUint8Array();
  }
  return null;
};
var equalDeleteSets = (ds1, ds2) => {
  if (ds1.clients.size !== ds2.clients.size)
    return false;
  for (const [client, deleteItems1] of ds1.clients.entries()) {
    const deleteItems2 = ds2.clients.get(client);
    if (deleteItems2 === undefined || deleteItems1.length !== deleteItems2.length)
      return false;
    for (let i = 0;i < deleteItems1.length; i++) {
      const di1 = deleteItems1[i];
      const di2 = deleteItems2[i];
      if (di1.clock !== di2.clock || di1.len !== di2.len) {
        return false;
      }
    }
  }
  return true;
};
var generateNewClientId = uint32;

class Doc extends ObservableV2 {
  constructor({ guid = uuidv4(), collectionid = null, gc = true, gcFilter = () => true, meta = null, autoLoad = false, shouldLoad = true } = {}) {
    super();
    this.gc = gc;
    this.gcFilter = gcFilter;
    this.clientID = generateNewClientId();
    this.guid = guid;
    this.collectionid = collectionid;
    this.share = new Map;
    this.store = new StructStore;
    this._transaction = null;
    this._transactionCleanups = [];
    this.subdocs = new Set;
    this._item = null;
    this.shouldLoad = shouldLoad;
    this.autoLoad = autoLoad;
    this.meta = meta;
    this.isLoaded = false;
    this.isSynced = false;
    this.isDestroyed = false;
    this.whenLoaded = create4((resolve) => {
      this.on("load", () => {
        this.isLoaded = true;
        resolve(this);
      });
    });
    const provideSyncedPromise = () => create4((resolve) => {
      const eventHandler = (isSynced) => {
        if (isSynced === undefined || isSynced === true) {
          this.off("sync", eventHandler);
          resolve();
        }
      };
      this.on("sync", eventHandler);
    });
    this.on("sync", (isSynced) => {
      if (isSynced === false && this.isSynced) {
        this.whenSynced = provideSyncedPromise();
      }
      this.isSynced = isSynced === undefined || isSynced === true;
      if (this.isSynced && !this.isLoaded) {
        this.emit("load", [this]);
      }
    });
    this.whenSynced = provideSyncedPromise();
  }
  load() {
    const item = this._item;
    if (item !== null && !this.shouldLoad) {
      transact(item.parent.doc, (transaction) => {
        transaction.subdocsLoaded.add(this);
      }, null, true);
    }
    this.shouldLoad = true;
  }
  getSubdocs() {
    return this.subdocs;
  }
  getSubdocGuids() {
    return new Set(from(this.subdocs).map((doc) => doc.guid));
  }
  transact(f, origin = null) {
    return transact(this, f, origin);
  }
  get(name, TypeConstructor = AbstractType) {
    const type = setIfUndefined(this.share, name, () => {
      const t = new TypeConstructor;
      t._integrate(this, null);
      return t;
    });
    const Constr = type.constructor;
    if (TypeConstructor !== AbstractType && Constr !== TypeConstructor) {
      if (Constr === AbstractType) {
        const t = new TypeConstructor;
        t._map = type._map;
        type._map.forEach((n) => {
          for (;n !== null; n = n.left) {
            n.parent = t;
          }
        });
        t._start = type._start;
        for (let n = t._start;n !== null; n = n.right) {
          n.parent = t;
        }
        t._length = type._length;
        this.share.set(name, t);
        t._integrate(this, null);
        return t;
      } else {
        throw new Error(`Type with the name ${name} has already been defined with a different constructor`);
      }
    }
    return type;
  }
  getArray(name = "") {
    return this.get(name, YArray);
  }
  getText(name = "") {
    return this.get(name, YText);
  }
  getMap(name = "") {
    return this.get(name, YMap);
  }
  getXmlElement(name = "") {
    return this.get(name, YXmlElement);
  }
  getXmlFragment(name = "") {
    return this.get(name, YXmlFragment);
  }
  toJSON() {
    const doc = {};
    this.share.forEach((value, key) => {
      doc[key] = value.toJSON();
    });
    return doc;
  }
  destroy() {
    this.isDestroyed = true;
    from(this.subdocs).forEach((subdoc) => subdoc.destroy());
    const item = this._item;
    if (item !== null) {
      this._item = null;
      const content = item.content;
      content.doc = new Doc({ guid: this.guid, ...content.opts, shouldLoad: false });
      content.doc._item = item;
      transact(item.parent.doc, (transaction) => {
        const doc = content.doc;
        if (!item.deleted) {
          transaction.subdocsAdded.add(doc);
        }
        transaction.subdocsRemoved.add(this);
      }, null, true);
    }
    this.emit("destroyed", [true]);
    this.emit("destroy", [this]);
    super.destroy();
  }
}

class DSDecoderV1 {
  constructor(decoder) {
    this.restDecoder = decoder;
  }
  resetDsCurVal() {}
  readDsClock() {
    return readVarUint(this.restDecoder);
  }
  readDsLen() {
    return readVarUint(this.restDecoder);
  }
}

class UpdateDecoderV1 extends DSDecoderV1 {
  readLeftID() {
    return createID(readVarUint(this.restDecoder), readVarUint(this.restDecoder));
  }
  readRightID() {
    return createID(readVarUint(this.restDecoder), readVarUint(this.restDecoder));
  }
  readClient() {
    return readVarUint(this.restDecoder);
  }
  readInfo() {
    return readUint8(this.restDecoder);
  }
  readString() {
    return readVarString(this.restDecoder);
  }
  readParentInfo() {
    return readVarUint(this.restDecoder) === 1;
  }
  readTypeRef() {
    return readVarUint(this.restDecoder);
  }
  readLen() {
    return readVarUint(this.restDecoder);
  }
  readAny() {
    return readAny(this.restDecoder);
  }
  readBuf() {
    return copyUint8Array(readVarUint8Array(this.restDecoder));
  }
  readJSON() {
    return JSON.parse(readVarString(this.restDecoder));
  }
  readKey() {
    return readVarString(this.restDecoder);
  }
}

class DSDecoderV2 {
  constructor(decoder) {
    this.dsCurrVal = 0;
    this.restDecoder = decoder;
  }
  resetDsCurVal() {
    this.dsCurrVal = 0;
  }
  readDsClock() {
    this.dsCurrVal += readVarUint(this.restDecoder);
    return this.dsCurrVal;
  }
  readDsLen() {
    const diff = readVarUint(this.restDecoder) + 1;
    this.dsCurrVal += diff;
    return diff;
  }
}

class UpdateDecoderV2 extends DSDecoderV2 {
  constructor(decoder) {
    super(decoder);
    this.keys = [];
    readVarUint(decoder);
    this.keyClockDecoder = new IntDiffOptRleDecoder(readVarUint8Array(decoder));
    this.clientDecoder = new UintOptRleDecoder(readVarUint8Array(decoder));
    this.leftClockDecoder = new IntDiffOptRleDecoder(readVarUint8Array(decoder));
    this.rightClockDecoder = new IntDiffOptRleDecoder(readVarUint8Array(decoder));
    this.infoDecoder = new RleDecoder(readVarUint8Array(decoder), readUint8);
    this.stringDecoder = new StringDecoder(readVarUint8Array(decoder));
    this.parentInfoDecoder = new RleDecoder(readVarUint8Array(decoder), readUint8);
    this.typeRefDecoder = new UintOptRleDecoder(readVarUint8Array(decoder));
    this.lenDecoder = new UintOptRleDecoder(readVarUint8Array(decoder));
  }
  readLeftID() {
    return new ID(this.clientDecoder.read(), this.leftClockDecoder.read());
  }
  readRightID() {
    return new ID(this.clientDecoder.read(), this.rightClockDecoder.read());
  }
  readClient() {
    return this.clientDecoder.read();
  }
  readInfo() {
    return this.infoDecoder.read();
  }
  readString() {
    return this.stringDecoder.read();
  }
  readParentInfo() {
    return this.parentInfoDecoder.read() === 1;
  }
  readTypeRef() {
    return this.typeRefDecoder.read();
  }
  readLen() {
    return this.lenDecoder.read();
  }
  readAny() {
    return readAny(this.restDecoder);
  }
  readBuf() {
    return readVarUint8Array(this.restDecoder);
  }
  readJSON() {
    return readAny(this.restDecoder);
  }
  readKey() {
    const keyClock = this.keyClockDecoder.read();
    if (keyClock < this.keys.length) {
      return this.keys[keyClock];
    } else {
      const key = this.stringDecoder.read();
      this.keys.push(key);
      return key;
    }
  }
}

class DSEncoderV1 {
  constructor() {
    this.restEncoder = createEncoder();
  }
  toUint8Array() {
    return toUint8Array(this.restEncoder);
  }
  resetDsCurVal() {}
  writeDsClock(clock) {
    writeVarUint(this.restEncoder, clock);
  }
  writeDsLen(len) {
    writeVarUint(this.restEncoder, len);
  }
}

class UpdateEncoderV1 extends DSEncoderV1 {
  writeLeftID(id) {
    writeVarUint(this.restEncoder, id.client);
    writeVarUint(this.restEncoder, id.clock);
  }
  writeRightID(id) {
    writeVarUint(this.restEncoder, id.client);
    writeVarUint(this.restEncoder, id.clock);
  }
  writeClient(client) {
    writeVarUint(this.restEncoder, client);
  }
  writeInfo(info) {
    writeUint8(this.restEncoder, info);
  }
  writeString(s) {
    writeVarString(this.restEncoder, s);
  }
  writeParentInfo(isYKey) {
    writeVarUint(this.restEncoder, isYKey ? 1 : 0);
  }
  writeTypeRef(info) {
    writeVarUint(this.restEncoder, info);
  }
  writeLen(len) {
    writeVarUint(this.restEncoder, len);
  }
  writeAny(any) {
    writeAny(this.restEncoder, any);
  }
  writeBuf(buf) {
    writeVarUint8Array(this.restEncoder, buf);
  }
  writeJSON(embed) {
    writeVarString(this.restEncoder, JSON.stringify(embed));
  }
  writeKey(key) {
    writeVarString(this.restEncoder, key);
  }
}

class DSEncoderV2 {
  constructor() {
    this.restEncoder = createEncoder();
    this.dsCurrVal = 0;
  }
  toUint8Array() {
    return toUint8Array(this.restEncoder);
  }
  resetDsCurVal() {
    this.dsCurrVal = 0;
  }
  writeDsClock(clock) {
    const diff = clock - this.dsCurrVal;
    this.dsCurrVal = clock;
    writeVarUint(this.restEncoder, diff);
  }
  writeDsLen(len) {
    if (len === 0) {
      unexpectedCase();
    }
    writeVarUint(this.restEncoder, len - 1);
    this.dsCurrVal += len;
  }
}

class UpdateEncoderV2 extends DSEncoderV2 {
  constructor() {
    super();
    this.keyMap = new Map;
    this.keyClock = 0;
    this.keyClockEncoder = new IntDiffOptRleEncoder;
    this.clientEncoder = new UintOptRleEncoder;
    this.leftClockEncoder = new IntDiffOptRleEncoder;
    this.rightClockEncoder = new IntDiffOptRleEncoder;
    this.infoEncoder = new RleEncoder(writeUint8);
    this.stringEncoder = new StringEncoder;
    this.parentInfoEncoder = new RleEncoder(writeUint8);
    this.typeRefEncoder = new UintOptRleEncoder;
    this.lenEncoder = new UintOptRleEncoder;
  }
  toUint8Array() {
    const encoder = createEncoder();
    writeVarUint(encoder, 0);
    writeVarUint8Array(encoder, this.keyClockEncoder.toUint8Array());
    writeVarUint8Array(encoder, this.clientEncoder.toUint8Array());
    writeVarUint8Array(encoder, this.leftClockEncoder.toUint8Array());
    writeVarUint8Array(encoder, this.rightClockEncoder.toUint8Array());
    writeVarUint8Array(encoder, toUint8Array(this.infoEncoder));
    writeVarUint8Array(encoder, this.stringEncoder.toUint8Array());
    writeVarUint8Array(encoder, toUint8Array(this.parentInfoEncoder));
    writeVarUint8Array(encoder, this.typeRefEncoder.toUint8Array());
    writeVarUint8Array(encoder, this.lenEncoder.toUint8Array());
    writeUint8Array(encoder, toUint8Array(this.restEncoder));
    return toUint8Array(encoder);
  }
  writeLeftID(id) {
    this.clientEncoder.write(id.client);
    this.leftClockEncoder.write(id.clock);
  }
  writeRightID(id) {
    this.clientEncoder.write(id.client);
    this.rightClockEncoder.write(id.clock);
  }
  writeClient(client) {
    this.clientEncoder.write(client);
  }
  writeInfo(info) {
    this.infoEncoder.write(info);
  }
  writeString(s) {
    this.stringEncoder.write(s);
  }
  writeParentInfo(isYKey) {
    this.parentInfoEncoder.write(isYKey ? 1 : 0);
  }
  writeTypeRef(info) {
    this.typeRefEncoder.write(info);
  }
  writeLen(len) {
    this.lenEncoder.write(len);
  }
  writeAny(any) {
    writeAny(this.restEncoder, any);
  }
  writeBuf(buf) {
    writeVarUint8Array(this.restEncoder, buf);
  }
  writeJSON(embed) {
    writeAny(this.restEncoder, embed);
  }
  writeKey(key) {
    const clock = this.keyMap.get(key);
    if (clock === undefined) {
      this.keyClockEncoder.write(this.keyClock++);
      this.stringEncoder.write(key);
    } else {
      this.keyClockEncoder.write(clock);
    }
  }
}
var writeStructs = (encoder, structs, client, clock) => {
  clock = max(clock, structs[0].id.clock);
  const startNewStructs = findIndexSS(structs, clock);
  writeVarUint(encoder.restEncoder, structs.length - startNewStructs);
  encoder.writeClient(client);
  writeVarUint(encoder.restEncoder, clock);
  const firstStruct = structs[startNewStructs];
  firstStruct.write(encoder, clock - firstStruct.id.clock);
  for (let i = startNewStructs + 1;i < structs.length; i++) {
    structs[i].write(encoder, 0);
  }
};
var writeClientsStructs = (encoder, store, _sm) => {
  const sm = new Map;
  _sm.forEach((clock, client) => {
    if (getState(store, client) > clock) {
      sm.set(client, clock);
    }
  });
  getStateVector(store).forEach((_clock, client) => {
    if (!_sm.has(client)) {
      sm.set(client, 0);
    }
  });
  writeVarUint(encoder.restEncoder, sm.size);
  from(sm.entries()).sort((a, b) => b[0] - a[0]).forEach(([client, clock]) => {
    writeStructs(encoder, store.clients.get(client), client, clock);
  });
};
var readClientsStructRefs = (decoder, doc) => {
  const clientRefs = create();
  const numOfStateUpdates = readVarUint(decoder.restDecoder);
  for (let i = 0;i < numOfStateUpdates; i++) {
    const numberOfStructs = readVarUint(decoder.restDecoder);
    const refs = new Array(numberOfStructs);
    const client = decoder.readClient();
    let clock = readVarUint(decoder.restDecoder);
    clientRefs.set(client, { i: 0, refs });
    for (let i = 0;i < numberOfStructs; i++) {
      const info = decoder.readInfo();
      switch (BITS5 & info) {
        case 0: {
          const len = decoder.readLen();
          refs[i] = new GC(createID(client, clock), len);
          clock += len;
          break;
        }
        case 10: {
          const len = readVarUint(decoder.restDecoder);
          refs[i] = new Skip(createID(client, clock), len);
          clock += len;
          break;
        }
        default: {
          const cantCopyParentInfo = (info & (BIT7 | BIT8)) === 0;
          const struct = new Item(createID(client, clock), null, (info & BIT8) === BIT8 ? decoder.readLeftID() : null, null, (info & BIT7) === BIT7 ? decoder.readRightID() : null, cantCopyParentInfo ? decoder.readParentInfo() ? doc.get(decoder.readString()) : decoder.readLeftID() : null, cantCopyParentInfo && (info & BIT6) === BIT6 ? decoder.readString() : null, readItemContent(decoder, info));
          refs[i] = struct;
          clock += struct.length;
        }
      }
    }
  }
  return clientRefs;
};
var integrateStructs = (transaction, store, clientsStructRefs) => {
  const stack = [];
  let clientsStructRefsIds = from(clientsStructRefs.keys()).sort((a, b) => a - b);
  if (clientsStructRefsIds.length === 0) {
    return null;
  }
  const getNextStructTarget = () => {
    if (clientsStructRefsIds.length === 0) {
      return null;
    }
    let nextStructsTarget = clientsStructRefs.get(clientsStructRefsIds[clientsStructRefsIds.length - 1]);
    while (nextStructsTarget.refs.length === nextStructsTarget.i) {
      clientsStructRefsIds.pop();
      if (clientsStructRefsIds.length > 0) {
        nextStructsTarget = clientsStructRefs.get(clientsStructRefsIds[clientsStructRefsIds.length - 1]);
      } else {
        return null;
      }
    }
    return nextStructsTarget;
  };
  let curStructsTarget = getNextStructTarget();
  if (curStructsTarget === null) {
    return null;
  }
  const restStructs = new StructStore;
  const missingSV = new Map;
  const updateMissingSv = (client, clock) => {
    const mclock = missingSV.get(client);
    if (mclock == null || mclock > clock) {
      missingSV.set(client, clock);
    }
  };
  let stackHead = curStructsTarget.refs[curStructsTarget.i++];
  const state = new Map;
  const addStackToRestSS = () => {
    for (const item of stack) {
      const client = item.id.client;
      const inapplicableItems = clientsStructRefs.get(client);
      if (inapplicableItems) {
        inapplicableItems.i--;
        restStructs.clients.set(client, inapplicableItems.refs.slice(inapplicableItems.i));
        clientsStructRefs.delete(client);
        inapplicableItems.i = 0;
        inapplicableItems.refs = [];
      } else {
        restStructs.clients.set(client, [item]);
      }
      clientsStructRefsIds = clientsStructRefsIds.filter((c) => c !== client);
    }
    stack.length = 0;
  };
  while (true) {
    if (stackHead.constructor !== Skip) {
      const localClock = setIfUndefined(state, stackHead.id.client, () => getState(store, stackHead.id.client));
      const offset = localClock - stackHead.id.clock;
      if (offset < 0) {
        stack.push(stackHead);
        updateMissingSv(stackHead.id.client, stackHead.id.clock - 1);
        addStackToRestSS();
      } else {
        const missing = stackHead.getMissing(transaction, store);
        if (missing !== null) {
          stack.push(stackHead);
          const structRefs = clientsStructRefs.get(missing) || { refs: [], i: 0 };
          if (structRefs.refs.length === structRefs.i) {
            updateMissingSv(missing, getState(store, missing));
            addStackToRestSS();
          } else {
            stackHead = structRefs.refs[structRefs.i++];
            continue;
          }
        } else if (offset === 0 || offset < stackHead.length) {
          stackHead.integrate(transaction, offset);
          state.set(stackHead.id.client, stackHead.id.clock + stackHead.length);
        }
      }
    }
    if (stack.length > 0) {
      stackHead = stack.pop();
    } else if (curStructsTarget !== null && curStructsTarget.i < curStructsTarget.refs.length) {
      stackHead = curStructsTarget.refs[curStructsTarget.i++];
    } else {
      curStructsTarget = getNextStructTarget();
      if (curStructsTarget === null) {
        break;
      } else {
        stackHead = curStructsTarget.refs[curStructsTarget.i++];
      }
    }
  }
  if (restStructs.clients.size > 0) {
    const encoder = new UpdateEncoderV2;
    writeClientsStructs(encoder, restStructs, new Map);
    writeVarUint(encoder.restEncoder, 0);
    return { missing: missingSV, update: encoder.toUint8Array() };
  }
  return null;
};
var writeStructsFromTransaction = (encoder, transaction) => writeClientsStructs(encoder, transaction.doc.store, transaction.beforeState);
var readUpdateV2 = (decoder, ydoc, transactionOrigin, structDecoder = new UpdateDecoderV2(decoder)) => transact(ydoc, (transaction) => {
  transaction.local = false;
  let retry = false;
  const doc = transaction.doc;
  const store = doc.store;
  const ss = readClientsStructRefs(structDecoder, doc);
  const restStructs = integrateStructs(transaction, store, ss);
  const pending = store.pendingStructs;
  if (pending) {
    for (const [client, clock] of pending.missing) {
      if (clock < getState(store, client)) {
        retry = true;
        break;
      }
    }
    if (restStructs) {
      for (const [client, clock] of restStructs.missing) {
        const mclock = pending.missing.get(client);
        if (mclock == null || mclock > clock) {
          pending.missing.set(client, clock);
        }
      }
      pending.update = mergeUpdatesV2([pending.update, restStructs.update]);
    }
  } else {
    store.pendingStructs = restStructs;
  }
  const dsRest = readAndApplyDeleteSet(structDecoder, transaction, store);
  if (store.pendingDs) {
    const pendingDSUpdate = new UpdateDecoderV2(createDecoder(store.pendingDs));
    readVarUint(pendingDSUpdate.restDecoder);
    const dsRest2 = readAndApplyDeleteSet(pendingDSUpdate, transaction, store);
    if (dsRest && dsRest2) {
      store.pendingDs = mergeUpdatesV2([dsRest, dsRest2]);
    } else {
      store.pendingDs = dsRest || dsRest2;
    }
  } else {
    store.pendingDs = dsRest;
  }
  if (retry) {
    const update = store.pendingStructs.update;
    store.pendingStructs = null;
    applyUpdateV2(transaction.doc, update);
  }
}, transactionOrigin, false);
var applyUpdateV2 = (ydoc, update, transactionOrigin, YDecoder = UpdateDecoderV2) => {
  const decoder = createDecoder(update);
  readUpdateV2(decoder, ydoc, transactionOrigin, new YDecoder(decoder));
};
var applyUpdate = (ydoc, update, transactionOrigin) => applyUpdateV2(ydoc, update, transactionOrigin, UpdateDecoderV1);
var writeStateAsUpdate = (encoder, doc, targetStateVector = new Map) => {
  writeClientsStructs(encoder, doc.store, targetStateVector);
  writeDeleteSet(encoder, createDeleteSetFromStructStore(doc.store));
};
var encodeStateAsUpdateV2 = (doc, encodedTargetStateVector = new Uint8Array([0]), encoder = new UpdateEncoderV2) => {
  const targetStateVector = decodeStateVector(encodedTargetStateVector);
  writeStateAsUpdate(encoder, doc, targetStateVector);
  const updates = [encoder.toUint8Array()];
  if (doc.store.pendingDs) {
    updates.push(doc.store.pendingDs);
  }
  if (doc.store.pendingStructs) {
    updates.push(diffUpdateV2(doc.store.pendingStructs.update, encodedTargetStateVector));
  }
  if (updates.length > 1) {
    if (encoder.constructor === UpdateEncoderV1) {
      return mergeUpdates(updates.map((update, i) => i === 0 ? update : convertUpdateFormatV2ToV1(update)));
    } else if (encoder.constructor === UpdateEncoderV2) {
      return mergeUpdatesV2(updates);
    }
  }
  return updates[0];
};
var encodeStateAsUpdate = (doc, encodedTargetStateVector) => encodeStateAsUpdateV2(doc, encodedTargetStateVector, new UpdateEncoderV1);
var readStateVector = (decoder) => {
  const ss = new Map;
  const ssLength = readVarUint(decoder.restDecoder);
  for (let i = 0;i < ssLength; i++) {
    const client = readVarUint(decoder.restDecoder);
    const clock = readVarUint(decoder.restDecoder);
    ss.set(client, clock);
  }
  return ss;
};
var decodeStateVector = (decodedState) => readStateVector(new DSDecoderV1(createDecoder(decodedState)));
var writeStateVector = (encoder, sv) => {
  writeVarUint(encoder.restEncoder, sv.size);
  from(sv.entries()).sort((a, b) => b[0] - a[0]).forEach(([client, clock]) => {
    writeVarUint(encoder.restEncoder, client);
    writeVarUint(encoder.restEncoder, clock);
  });
  return encoder;
};
var writeDocumentStateVector = (encoder, doc) => writeStateVector(encoder, getStateVector(doc.store));
var encodeStateVectorV2 = (doc, encoder = new DSEncoderV2) => {
  if (doc instanceof Map) {
    writeStateVector(encoder, doc);
  } else {
    writeDocumentStateVector(encoder, doc);
  }
  return encoder.toUint8Array();
};
var encodeStateVector = (doc) => encodeStateVectorV2(doc, new DSEncoderV1);

class EventHandler {
  constructor() {
    this.l = [];
  }
}
var createEventHandler = () => new EventHandler;
var addEventHandlerListener = (eventHandler, f) => eventHandler.l.push(f);
var removeEventHandlerListener = (eventHandler, f) => {
  const l = eventHandler.l;
  const len = l.length;
  eventHandler.l = l.filter((g) => f !== g);
  if (len === eventHandler.l.length) {
    console.error("[yjs] Tried to remove event handler that doesn't exist.");
  }
};
var callEventHandlerListeners = (eventHandler, arg0, arg1) => callAll(eventHandler.l, [arg0, arg1]);

class ID {
  constructor(client, clock) {
    this.client = client;
    this.clock = clock;
  }
}
var compareIDs = (a, b) => a === b || a !== null && b !== null && a.client === b.client && a.clock === b.clock;
var createID = (client, clock) => new ID(client, clock);
var findRootTypeKey = (type) => {
  for (const [key, value] of type.doc.share.entries()) {
    if (value === type) {
      return key;
    }
  }
  throw unexpectedCase();
};
class Snapshot {
  constructor(ds, sv) {
    this.ds = ds;
    this.sv = sv;
  }
}
var createSnapshot = (ds, sm) => new Snapshot(ds, sm);
var emptySnapshot = createSnapshot(createDeleteSet(), new Map);
var snapshot = (doc) => createSnapshot(createDeleteSetFromStructStore(doc.store), getStateVector(doc.store));
var isVisible = (item, snapshot) => snapshot === undefined ? !item.deleted : snapshot.sv.has(item.id.client) && (snapshot.sv.get(item.id.client) || 0) > item.id.clock && !isDeleted(snapshot.ds, item.id);
var splitSnapshotAffectedStructs = (transaction, snapshot) => {
  const meta = setIfUndefined(transaction.meta, splitSnapshotAffectedStructs, create2);
  const store = transaction.doc.store;
  if (!meta.has(snapshot)) {
    snapshot.sv.forEach((clock, client) => {
      if (clock < getState(store, client)) {
        getItemCleanStart(transaction, createID(client, clock));
      }
    });
    iterateDeletedStructs(transaction, snapshot.ds, (_item) => {});
    meta.add(snapshot);
  }
};
var snapshotContainsUpdateV2 = (snapshot, update, YDecoder = UpdateDecoderV2) => {
  const updateDecoder = new YDecoder(createDecoder(update));
  const lazyDecoder = new LazyStructReader(updateDecoder, false);
  for (let curr = lazyDecoder.curr;curr !== null; curr = lazyDecoder.next()) {
    if ((snapshot.sv.get(curr.id.client) || 0) < curr.id.clock + curr.length) {
      return false;
    }
  }
  const mergedDS = mergeDeleteSets([snapshot.ds, readDeleteSet(updateDecoder)]);
  return equalDeleteSets(snapshot.ds, mergedDS);
};
var snapshotContainsUpdate = (snapshot, update) => snapshotContainsUpdateV2(snapshot, update, UpdateDecoderV1);

class StructStore {
  constructor() {
    this.clients = new Map;
    this.pendingStructs = null;
    this.pendingDs = null;
  }
}
var getStateVector = (store) => {
  const sm = new Map;
  store.clients.forEach((structs, client) => {
    const struct = structs[structs.length - 1];
    sm.set(client, struct.id.clock + struct.length);
  });
  return sm;
};
var getState = (store, client) => {
  const structs = store.clients.get(client);
  if (structs === undefined) {
    return 0;
  }
  const lastStruct = structs[structs.length - 1];
  return lastStruct.id.clock + lastStruct.length;
};
var addStruct = (store, struct) => {
  let structs = store.clients.get(struct.id.client);
  if (structs === undefined) {
    structs = [];
    store.clients.set(struct.id.client, structs);
  } else {
    const lastStruct = structs[structs.length - 1];
    if (lastStruct.id.clock + lastStruct.length !== struct.id.clock) {
      throw unexpectedCase();
    }
  }
  structs.push(struct);
};
var findIndexSS = (structs, clock) => {
  let left = 0;
  let right = structs.length - 1;
  let mid = structs[right];
  let midclock = mid.id.clock;
  if (midclock === clock) {
    return right;
  }
  let midindex = floor(clock / (midclock + mid.length - 1) * right);
  while (left <= right) {
    mid = structs[midindex];
    midclock = mid.id.clock;
    if (midclock <= clock) {
      if (clock < midclock + mid.length) {
        return midindex;
      }
      left = midindex + 1;
    } else {
      right = midindex - 1;
    }
    midindex = floor((left + right) / 2);
  }
  throw unexpectedCase();
};
var find = (store, id) => {
  const structs = store.clients.get(id.client);
  return structs[findIndexSS(structs, id.clock)];
};
var getItem = find;
var findIndexCleanStart = (transaction, structs, clock) => {
  const index = findIndexSS(structs, clock);
  const struct = structs[index];
  if (struct.id.clock < clock && struct instanceof Item) {
    structs.splice(index + 1, 0, splitItem(transaction, struct, clock - struct.id.clock));
    return index + 1;
  }
  return index;
};
var getItemCleanStart = (transaction, id) => {
  const structs = transaction.doc.store.clients.get(id.client);
  return structs[findIndexCleanStart(transaction, structs, id.clock)];
};
var getItemCleanEnd = (transaction, store, id) => {
  const structs = store.clients.get(id.client);
  const index = findIndexSS(structs, id.clock);
  const struct = structs[index];
  if (id.clock !== struct.id.clock + struct.length - 1 && struct.constructor !== GC) {
    structs.splice(index + 1, 0, splitItem(transaction, struct, id.clock - struct.id.clock + 1));
  }
  return struct;
};
var replaceStruct = (store, struct, newStruct) => {
  const structs = store.clients.get(struct.id.client);
  structs[findIndexSS(structs, struct.id.clock)] = newStruct;
};
var iterateStructs = (transaction, structs, clockStart, len, f) => {
  if (len === 0) {
    return;
  }
  const clockEnd = clockStart + len;
  let index = findIndexCleanStart(transaction, structs, clockStart);
  let struct;
  do {
    struct = structs[index++];
    if (clockEnd < struct.id.clock + struct.length) {
      findIndexCleanStart(transaction, structs, clockEnd);
    }
    f(struct);
  } while (index < structs.length && structs[index].id.clock < clockEnd);
};

class Transaction {
  constructor(doc, origin, local) {
    this.doc = doc;
    this.deleteSet = new DeleteSet;
    this.beforeState = getStateVector(doc.store);
    this.afterState = new Map;
    this.changed = new Map;
    this.changedParentTypes = new Map;
    this._mergeStructs = [];
    this.origin = origin;
    this.meta = new Map;
    this.local = local;
    this.subdocsAdded = new Set;
    this.subdocsRemoved = new Set;
    this.subdocsLoaded = new Set;
    this._needFormattingCleanup = false;
  }
}
var writeUpdateMessageFromTransaction = (encoder, transaction) => {
  if (transaction.deleteSet.clients.size === 0 && !any(transaction.afterState, (clock, client) => transaction.beforeState.get(client) !== clock)) {
    return false;
  }
  sortAndMergeDeleteSet(transaction.deleteSet);
  writeStructsFromTransaction(encoder, transaction);
  writeDeleteSet(encoder, transaction.deleteSet);
  return true;
};
var addChangedTypeToTransaction = (transaction, type, parentSub) => {
  const item = type._item;
  if (item === null || item.id.clock < (transaction.beforeState.get(item.id.client) || 0) && !item.deleted) {
    setIfUndefined(transaction.changed, type, create2).add(parentSub);
  }
};
var tryToMergeWithLefts = (structs, pos) => {
  let right = structs[pos];
  let left = structs[pos - 1];
  let i = pos;
  for (;i > 0; right = left, left = structs[--i - 1]) {
    if (left.deleted === right.deleted && left.constructor === right.constructor) {
      if (left.mergeWith(right)) {
        if (right instanceof Item && right.parentSub !== null && right.parent._map.get(right.parentSub) === right) {
          right.parent._map.set(right.parentSub, left);
        }
        continue;
      }
    }
    break;
  }
  const merged = pos - i;
  if (merged) {
    structs.splice(pos + 1 - merged, merged);
  }
  return merged;
};
var tryGcDeleteSet = (ds, store, gcFilter) => {
  for (const [client, deleteItems] of ds.clients.entries()) {
    const structs = store.clients.get(client);
    for (let di = deleteItems.length - 1;di >= 0; di--) {
      const deleteItem = deleteItems[di];
      const endDeleteItemClock = deleteItem.clock + deleteItem.len;
      for (let si = findIndexSS(structs, deleteItem.clock), struct = structs[si];si < structs.length && struct.id.clock < endDeleteItemClock; struct = structs[++si]) {
        const struct = structs[si];
        if (deleteItem.clock + deleteItem.len <= struct.id.clock) {
          break;
        }
        if (struct instanceof Item && struct.deleted && !struct.keep && gcFilter(struct)) {
          struct.gc(store, false);
        }
      }
    }
  }
};
var tryMergeDeleteSet = (ds, store) => {
  ds.clients.forEach((deleteItems, client) => {
    const structs = store.clients.get(client);
    for (let di = deleteItems.length - 1;di >= 0; di--) {
      const deleteItem = deleteItems[di];
      const mostRightIndexToCheck = min(structs.length - 1, 1 + findIndexSS(structs, deleteItem.clock + deleteItem.len - 1));
      for (let si = mostRightIndexToCheck, struct = structs[si];si > 0 && struct.id.clock >= deleteItem.clock; struct = structs[si]) {
        si -= 1 + tryToMergeWithLefts(structs, si);
      }
    }
  });
};
var cleanupTransactions = (transactionCleanups, i) => {
  if (i < transactionCleanups.length) {
    const transaction = transactionCleanups[i];
    const doc = transaction.doc;
    const store = doc.store;
    const ds = transaction.deleteSet;
    const mergeStructs = transaction._mergeStructs;
    try {
      sortAndMergeDeleteSet(ds);
      transaction.afterState = getStateVector(transaction.doc.store);
      doc.emit("beforeObserverCalls", [transaction, doc]);
      const fs = [];
      transaction.changed.forEach((subs, itemtype) => fs.push(() => {
        if (itemtype._item === null || !itemtype._item.deleted) {
          itemtype._callObserver(transaction, subs);
        }
      }));
      fs.push(() => {
        transaction.changedParentTypes.forEach((events, type) => {
          if (type._dEH.l.length > 0 && (type._item === null || !type._item.deleted)) {
            fs.push(() => {
              events = events.filter((event) => event.target._item === null || !event.target._item.deleted);
              events.forEach((event) => {
                event.currentTarget = type;
                event._path = null;
              });
              events.sort((event1, event2) => event1.path.length - event2.path.length);
              callEventHandlerListeners(type._dEH, events, transaction);
            });
          }
        });
        fs.push(() => doc.emit("afterTransaction", [transaction, doc]));
        fs.push(() => {
          if (transaction._needFormattingCleanup) {
            cleanupYTextAfterTransaction(transaction);
          }
        });
      });
      callAll(fs, []);
    } finally {
      if (doc.gc) {
        tryGcDeleteSet(ds, store, doc.gcFilter);
      }
      tryMergeDeleteSet(ds, store);
      transaction.afterState.forEach((clock, client) => {
        const beforeClock = transaction.beforeState.get(client) || 0;
        if (beforeClock !== clock) {
          const structs = store.clients.get(client);
          const firstChangePos = max(findIndexSS(structs, beforeClock), 1);
          for (let i = structs.length - 1;i >= firstChangePos; ) {
            i -= 1 + tryToMergeWithLefts(structs, i);
          }
        }
      });
      for (let i = mergeStructs.length - 1;i >= 0; i--) {
        const { client, clock } = mergeStructs[i].id;
        const structs = store.clients.get(client);
        const replacedStructPos = findIndexSS(structs, clock);
        if (replacedStructPos + 1 < structs.length) {
          if (tryToMergeWithLefts(structs, replacedStructPos + 1) > 1) {
            continue;
          }
        }
        if (replacedStructPos > 0) {
          tryToMergeWithLefts(structs, replacedStructPos);
        }
      }
      if (!transaction.local && transaction.afterState.get(doc.clientID) !== transaction.beforeState.get(doc.clientID)) {
        print(ORANGE, BOLD, "[yjs] ", UNBOLD, RED, "Changed the client-id because another client seems to be using it.");
        doc.clientID = generateNewClientId();
      }
      doc.emit("afterTransactionCleanup", [transaction, doc]);
      if (doc._observers.has("update")) {
        const encoder = new UpdateEncoderV1;
        const hasContent = writeUpdateMessageFromTransaction(encoder, transaction);
        if (hasContent) {
          doc.emit("update", [encoder.toUint8Array(), transaction.origin, doc, transaction]);
        }
      }
      if (doc._observers.has("updateV2")) {
        const encoder = new UpdateEncoderV2;
        const hasContent = writeUpdateMessageFromTransaction(encoder, transaction);
        if (hasContent) {
          doc.emit("updateV2", [encoder.toUint8Array(), transaction.origin, doc, transaction]);
        }
      }
      const { subdocsAdded, subdocsLoaded, subdocsRemoved } = transaction;
      if (subdocsAdded.size > 0 || subdocsRemoved.size > 0 || subdocsLoaded.size > 0) {
        subdocsAdded.forEach((subdoc) => {
          subdoc.clientID = doc.clientID;
          if (subdoc.collectionid == null) {
            subdoc.collectionid = doc.collectionid;
          }
          doc.subdocs.add(subdoc);
        });
        subdocsRemoved.forEach((subdoc) => doc.subdocs.delete(subdoc));
        doc.emit("subdocs", [{ loaded: subdocsLoaded, added: subdocsAdded, removed: subdocsRemoved }, doc, transaction]);
        subdocsRemoved.forEach((subdoc) => subdoc.destroy());
      }
      if (transactionCleanups.length <= i + 1) {
        doc._transactionCleanups = [];
        doc.emit("afterAllTransactions", [doc, transactionCleanups]);
      } else {
        cleanupTransactions(transactionCleanups, i + 1);
      }
    }
  }
};
var transact = (doc, f, origin = null, local = true) => {
  const transactionCleanups = doc._transactionCleanups;
  let initialCall = false;
  let result = null;
  if (doc._transaction === null) {
    initialCall = true;
    doc._transaction = new Transaction(doc, origin, local);
    transactionCleanups.push(doc._transaction);
    if (transactionCleanups.length === 1) {
      doc.emit("beforeAllTransactions", [doc]);
    }
    doc.emit("beforeTransaction", [doc._transaction, doc]);
  }
  try {
    result = f(doc._transaction);
  } finally {
    if (initialCall) {
      const finishCleanup = doc._transaction === transactionCleanups[0];
      doc._transaction = null;
      if (finishCleanup) {
        cleanupTransactions(transactionCleanups, 0);
      }
    }
  }
  return result;
};
function* lazyStructReaderGenerator(decoder) {
  const numOfStateUpdates = readVarUint(decoder.restDecoder);
  for (let i = 0;i < numOfStateUpdates; i++) {
    const numberOfStructs = readVarUint(decoder.restDecoder);
    const client = decoder.readClient();
    let clock = readVarUint(decoder.restDecoder);
    for (let i = 0;i < numberOfStructs; i++) {
      const info = decoder.readInfo();
      if (info === 10) {
        const len = readVarUint(decoder.restDecoder);
        yield new Skip(createID(client, clock), len);
        clock += len;
      } else if ((BITS5 & info) !== 0) {
        const cantCopyParentInfo = (info & (BIT7 | BIT8)) === 0;
        const struct = new Item(createID(client, clock), null, (info & BIT8) === BIT8 ? decoder.readLeftID() : null, null, (info & BIT7) === BIT7 ? decoder.readRightID() : null, cantCopyParentInfo ? decoder.readParentInfo() ? decoder.readString() : decoder.readLeftID() : null, cantCopyParentInfo && (info & BIT6) === BIT6 ? decoder.readString() : null, readItemContent(decoder, info));
        yield struct;
        clock += struct.length;
      } else {
        const len = decoder.readLen();
        yield new GC(createID(client, clock), len);
        clock += len;
      }
    }
  }
}

class LazyStructReader {
  constructor(decoder, filterSkips) {
    this.gen = lazyStructReaderGenerator(decoder);
    this.curr = null;
    this.done = false;
    this.filterSkips = filterSkips;
    this.next();
  }
  next() {
    do {
      this.curr = this.gen.next().value || null;
    } while (this.filterSkips && this.curr !== null && this.curr.constructor === Skip);
    return this.curr;
  }
}
class LazyStructWriter {
  constructor(encoder) {
    this.currClient = 0;
    this.startClock = 0;
    this.written = 0;
    this.encoder = encoder;
    this.clientStructs = [];
  }
}
var mergeUpdates = (updates) => mergeUpdatesV2(updates, UpdateDecoderV1, UpdateEncoderV1);
var sliceStruct = (left, diff) => {
  if (left.constructor === GC) {
    const { client, clock } = left.id;
    return new GC(createID(client, clock + diff), left.length - diff);
  } else if (left.constructor === Skip) {
    const { client, clock } = left.id;
    return new Skip(createID(client, clock + diff), left.length - diff);
  } else {
    const leftItem = left;
    const { client, clock } = leftItem.id;
    return new Item(createID(client, clock + diff), null, createID(client, clock + diff - 1), null, leftItem.rightOrigin, leftItem.parent, leftItem.parentSub, leftItem.content.splice(diff));
  }
};
var mergeUpdatesV2 = (updates, YDecoder = UpdateDecoderV2, YEncoder = UpdateEncoderV2) => {
  if (updates.length === 1) {
    return updates[0];
  }
  const updateDecoders = updates.map((update) => new YDecoder(createDecoder(update)));
  let lazyStructDecoders = updateDecoders.map((decoder) => new LazyStructReader(decoder, true));
  let currWrite = null;
  const updateEncoder = new YEncoder;
  const lazyStructEncoder = new LazyStructWriter(updateEncoder);
  while (true) {
    lazyStructDecoders = lazyStructDecoders.filter((dec) => dec.curr !== null);
    lazyStructDecoders.sort((dec1, dec2) => {
      if (dec1.curr.id.client === dec2.curr.id.client) {
        const clockDiff = dec1.curr.id.clock - dec2.curr.id.clock;
        if (clockDiff === 0) {
          return dec1.curr.constructor === dec2.curr.constructor ? 0 : dec1.curr.constructor === Skip ? 1 : -1;
        } else {
          return clockDiff;
        }
      } else {
        return dec2.curr.id.client - dec1.curr.id.client;
      }
    });
    if (lazyStructDecoders.length === 0) {
      break;
    }
    const currDecoder = lazyStructDecoders[0];
    const firstClient = currDecoder.curr.id.client;
    if (currWrite !== null) {
      let curr = currDecoder.curr;
      let iterated = false;
      while (curr !== null && curr.id.clock + curr.length <= currWrite.struct.id.clock + currWrite.struct.length && curr.id.client >= currWrite.struct.id.client) {
        curr = currDecoder.next();
        iterated = true;
      }
      if (curr === null || curr.id.client !== firstClient || iterated && curr.id.clock > currWrite.struct.id.clock + currWrite.struct.length) {
        continue;
      }
      if (firstClient !== currWrite.struct.id.client) {
        writeStructToLazyStructWriter(lazyStructEncoder, currWrite.struct, currWrite.offset);
        currWrite = { struct: curr, offset: 0 };
        currDecoder.next();
      } else {
        if (currWrite.struct.id.clock + currWrite.struct.length < curr.id.clock) {
          if (currWrite.struct.constructor === Skip) {
            currWrite.struct.length = curr.id.clock + curr.length - currWrite.struct.id.clock;
          } else {
            writeStructToLazyStructWriter(lazyStructEncoder, currWrite.struct, currWrite.offset);
            const diff = curr.id.clock - currWrite.struct.id.clock - currWrite.struct.length;
            const struct = new Skip(createID(firstClient, currWrite.struct.id.clock + currWrite.struct.length), diff);
            currWrite = { struct, offset: 0 };
          }
        } else {
          const diff = currWrite.struct.id.clock + currWrite.struct.length - curr.id.clock;
          if (diff > 0) {
            if (currWrite.struct.constructor === Skip) {
              currWrite.struct.length -= diff;
            } else {
              curr = sliceStruct(curr, diff);
            }
          }
          if (!currWrite.struct.mergeWith(curr)) {
            writeStructToLazyStructWriter(lazyStructEncoder, currWrite.struct, currWrite.offset);
            currWrite = { struct: curr, offset: 0 };
            currDecoder.next();
          }
        }
      }
    } else {
      currWrite = { struct: currDecoder.curr, offset: 0 };
      currDecoder.next();
    }
    for (let next = currDecoder.curr;next !== null && next.id.client === firstClient && next.id.clock === currWrite.struct.id.clock + currWrite.struct.length && next.constructor !== Skip; next = currDecoder.next()) {
      writeStructToLazyStructWriter(lazyStructEncoder, currWrite.struct, currWrite.offset);
      currWrite = { struct: next, offset: 0 };
    }
  }
  if (currWrite !== null) {
    writeStructToLazyStructWriter(lazyStructEncoder, currWrite.struct, currWrite.offset);
    currWrite = null;
  }
  finishLazyStructWriting(lazyStructEncoder);
  const dss = updateDecoders.map((decoder) => readDeleteSet(decoder));
  const ds = mergeDeleteSets(dss);
  writeDeleteSet(updateEncoder, ds);
  return updateEncoder.toUint8Array();
};
var diffUpdateV2 = (update, sv, YDecoder = UpdateDecoderV2, YEncoder = UpdateEncoderV2) => {
  const state = decodeStateVector(sv);
  const encoder = new YEncoder;
  const lazyStructWriter = new LazyStructWriter(encoder);
  const decoder = new YDecoder(createDecoder(update));
  const reader = new LazyStructReader(decoder, false);
  while (reader.curr) {
    const curr = reader.curr;
    const currClient = curr.id.client;
    const svClock = state.get(currClient) || 0;
    if (reader.curr.constructor === Skip) {
      reader.next();
      continue;
    }
    if (curr.id.clock + curr.length > svClock) {
      writeStructToLazyStructWriter(lazyStructWriter, curr, max(svClock - curr.id.clock, 0));
      reader.next();
      while (reader.curr && reader.curr.id.client === currClient) {
        writeStructToLazyStructWriter(lazyStructWriter, reader.curr, 0);
        reader.next();
      }
    } else {
      while (reader.curr && reader.curr.id.client === currClient && reader.curr.id.clock + reader.curr.length <= svClock) {
        reader.next();
      }
    }
  }
  finishLazyStructWriting(lazyStructWriter);
  const ds = readDeleteSet(decoder);
  writeDeleteSet(encoder, ds);
  return encoder.toUint8Array();
};
var flushLazyStructWriter = (lazyWriter) => {
  if (lazyWriter.written > 0) {
    lazyWriter.clientStructs.push({ written: lazyWriter.written, restEncoder: toUint8Array(lazyWriter.encoder.restEncoder) });
    lazyWriter.encoder.restEncoder = createEncoder();
    lazyWriter.written = 0;
  }
};
var writeStructToLazyStructWriter = (lazyWriter, struct, offset) => {
  if (lazyWriter.written > 0 && lazyWriter.currClient !== struct.id.client) {
    flushLazyStructWriter(lazyWriter);
  }
  if (lazyWriter.written === 0) {
    lazyWriter.currClient = struct.id.client;
    lazyWriter.encoder.writeClient(struct.id.client);
    writeVarUint(lazyWriter.encoder.restEncoder, struct.id.clock + offset);
  }
  struct.write(lazyWriter.encoder, offset);
  lazyWriter.written++;
};
var finishLazyStructWriting = (lazyWriter) => {
  flushLazyStructWriter(lazyWriter);
  const restEncoder = lazyWriter.encoder.restEncoder;
  writeVarUint(restEncoder, lazyWriter.clientStructs.length);
  for (let i = 0;i < lazyWriter.clientStructs.length; i++) {
    const partStructs = lazyWriter.clientStructs[i];
    writeVarUint(restEncoder, partStructs.written);
    writeUint8Array(restEncoder, partStructs.restEncoder);
  }
};
var convertUpdateFormat = (update, blockTransformer, YDecoder, YEncoder) => {
  const updateDecoder = new YDecoder(createDecoder(update));
  const lazyDecoder = new LazyStructReader(updateDecoder, false);
  const updateEncoder = new YEncoder;
  const lazyWriter = new LazyStructWriter(updateEncoder);
  for (let curr = lazyDecoder.curr;curr !== null; curr = lazyDecoder.next()) {
    writeStructToLazyStructWriter(lazyWriter, blockTransformer(curr), 0);
  }
  finishLazyStructWriting(lazyWriter);
  const ds = readDeleteSet(updateDecoder);
  writeDeleteSet(updateEncoder, ds);
  return updateEncoder.toUint8Array();
};
var convertUpdateFormatV2ToV1 = (update) => convertUpdateFormat(update, id2, UpdateDecoderV2, UpdateEncoderV1);
var errorComputeChanges = "You must not compute changes after the event-handler fired.";

class YEvent {
  constructor(target, transaction) {
    this.target = target;
    this.currentTarget = target;
    this.transaction = transaction;
    this._changes = null;
    this._keys = null;
    this._delta = null;
    this._path = null;
  }
  get path() {
    return this._path || (this._path = getPathTo(this.currentTarget, this.target));
  }
  deletes(struct) {
    return isDeleted(this.transaction.deleteSet, struct.id);
  }
  get keys() {
    if (this._keys === null) {
      if (this.transaction.doc._transactionCleanups.length === 0) {
        throw create3(errorComputeChanges);
      }
      const keys = new Map;
      const target = this.target;
      const changed = this.transaction.changed.get(target);
      changed.forEach((key) => {
        if (key !== null) {
          const item = target._map.get(key);
          let action;
          let oldValue;
          if (this.adds(item)) {
            let prev = item.left;
            while (prev !== null && this.adds(prev)) {
              prev = prev.left;
            }
            if (this.deletes(item)) {
              if (prev !== null && this.deletes(prev)) {
                action = "delete";
                oldValue = last(prev.content.getContent());
              } else {
                return;
              }
            } else {
              if (prev !== null && this.deletes(prev)) {
                action = "update";
                oldValue = last(prev.content.getContent());
              } else {
                action = "add";
                oldValue = undefined;
              }
            }
          } else {
            if (this.deletes(item)) {
              action = "delete";
              oldValue = last(item.content.getContent());
            } else {
              return;
            }
          }
          keys.set(key, { action, oldValue });
        }
      });
      this._keys = keys;
    }
    return this._keys;
  }
  get delta() {
    return this.changes.delta;
  }
  adds(struct) {
    return struct.id.clock >= (this.transaction.beforeState.get(struct.id.client) || 0);
  }
  get changes() {
    let changes = this._changes;
    if (changes === null) {
      if (this.transaction.doc._transactionCleanups.length === 0) {
        throw create3(errorComputeChanges);
      }
      const target = this.target;
      const added = create2();
      const deleted = create2();
      const delta = [];
      changes = {
        added,
        deleted,
        delta,
        keys: this.keys
      };
      const changed = this.transaction.changed.get(target);
      if (changed.has(null)) {
        let lastOp = null;
        const packOp = () => {
          if (lastOp) {
            delta.push(lastOp);
          }
        };
        for (let item = target._start;item !== null; item = item.right) {
          if (item.deleted) {
            if (this.deletes(item) && !this.adds(item)) {
              if (lastOp === null || lastOp.delete === undefined) {
                packOp();
                lastOp = { delete: 0 };
              }
              lastOp.delete += item.length;
              deleted.add(item);
            }
          } else {
            if (this.adds(item)) {
              if (lastOp === null || lastOp.insert === undefined) {
                packOp();
                lastOp = { insert: [] };
              }
              lastOp.insert = lastOp.insert.concat(item.content.getContent());
              added.add(item);
            } else {
              if (lastOp === null || lastOp.retain === undefined) {
                packOp();
                lastOp = { retain: 0 };
              }
              lastOp.retain += item.length;
            }
          }
        }
        if (lastOp !== null && lastOp.retain === undefined) {
          packOp();
        }
      }
      this._changes = changes;
    }
    return changes;
  }
}
var getPathTo = (parent, child) => {
  const path = [];
  while (child._item !== null && child !== parent) {
    if (child._item.parentSub !== null) {
      path.unshift(child._item.parentSub);
    } else {
      let i = 0;
      let c = child._item.parent._start;
      while (c !== child._item && c !== null) {
        if (!c.deleted && c.countable) {
          i += c.length;
        }
        c = c.right;
      }
      path.unshift(i);
    }
    child = child._item.parent;
  }
  return path;
};
var warnPrematureAccess = () => {
  warn2("Invalid access: Add Yjs type to a document before reading data.");
};
var maxSearchMarker = 80;
var globalSearchMarkerTimestamp = 0;

class ArraySearchMarker {
  constructor(p, index) {
    p.marker = true;
    this.p = p;
    this.index = index;
    this.timestamp = globalSearchMarkerTimestamp++;
  }
}
var refreshMarkerTimestamp = (marker) => {
  marker.timestamp = globalSearchMarkerTimestamp++;
};
var overwriteMarker = (marker, p, index) => {
  marker.p.marker = false;
  marker.p = p;
  p.marker = true;
  marker.index = index;
  marker.timestamp = globalSearchMarkerTimestamp++;
};
var markPosition = (searchMarker, p, index) => {
  if (searchMarker.length >= maxSearchMarker) {
    const marker = searchMarker.reduce((a, b) => a.timestamp < b.timestamp ? a : b);
    overwriteMarker(marker, p, index);
    return marker;
  } else {
    const pm = new ArraySearchMarker(p, index);
    searchMarker.push(pm);
    return pm;
  }
};
var findMarker = (yarray, index) => {
  if (yarray._start === null || index === 0 || yarray._searchMarker === null) {
    return null;
  }
  const marker = yarray._searchMarker.length === 0 ? null : yarray._searchMarker.reduce((a, b) => abs(index - a.index) < abs(index - b.index) ? a : b);
  let p = yarray._start;
  let pindex = 0;
  if (marker !== null) {
    p = marker.p;
    pindex = marker.index;
    refreshMarkerTimestamp(marker);
  }
  while (p.right !== null && pindex < index) {
    if (!p.deleted && p.countable) {
      if (index < pindex + p.length) {
        break;
      }
      pindex += p.length;
    }
    p = p.right;
  }
  while (p.left !== null && pindex > index) {
    p = p.left;
    if (!p.deleted && p.countable) {
      pindex -= p.length;
    }
  }
  while (p.left !== null && p.left.id.client === p.id.client && p.left.id.clock + p.left.length === p.id.clock) {
    p = p.left;
    if (!p.deleted && p.countable) {
      pindex -= p.length;
    }
  }
  if (marker !== null && abs(marker.index - pindex) < p.parent.length / maxSearchMarker) {
    overwriteMarker(marker, p, pindex);
    return marker;
  } else {
    return markPosition(yarray._searchMarker, p, pindex);
  }
};
var updateMarkerChanges = (searchMarker, index, len) => {
  for (let i = searchMarker.length - 1;i >= 0; i--) {
    const m = searchMarker[i];
    if (len > 0) {
      let p = m.p;
      p.marker = false;
      while (p && (p.deleted || !p.countable)) {
        p = p.left;
        if (p && !p.deleted && p.countable) {
          m.index -= p.length;
        }
      }
      if (p === null || p.marker === true) {
        searchMarker.splice(i, 1);
        continue;
      }
      m.p = p;
      p.marker = true;
    }
    if (index < m.index || len > 0 && index === m.index) {
      m.index = max(index, m.index + len);
    }
  }
};
var callTypeObservers = (type, transaction, event) => {
  const changedType = type;
  const changedParentTypes = transaction.changedParentTypes;
  while (true) {
    setIfUndefined(changedParentTypes, type, () => []).push(event);
    if (type._item === null) {
      break;
    }
    type = type._item.parent;
  }
  callEventHandlerListeners(changedType._eH, event, transaction);
};

class AbstractType {
  constructor() {
    this._item = null;
    this._map = new Map;
    this._start = null;
    this.doc = null;
    this._length = 0;
    this._eH = createEventHandler();
    this._dEH = createEventHandler();
    this._searchMarker = null;
  }
  get parent() {
    return this._item ? this._item.parent : null;
  }
  _integrate(y, item) {
    this.doc = y;
    this._item = item;
  }
  _copy() {
    throw methodUnimplemented();
  }
  clone() {
    throw methodUnimplemented();
  }
  _write(_encoder) {}
  get _first() {
    let n = this._start;
    while (n !== null && n.deleted) {
      n = n.right;
    }
    return n;
  }
  _callObserver(transaction, _parentSubs) {
    if (!transaction.local && this._searchMarker) {
      this._searchMarker.length = 0;
    }
  }
  observe(f) {
    addEventHandlerListener(this._eH, f);
  }
  observeDeep(f) {
    addEventHandlerListener(this._dEH, f);
  }
  unobserve(f) {
    removeEventHandlerListener(this._eH, f);
  }
  unobserveDeep(f) {
    removeEventHandlerListener(this._dEH, f);
  }
  toJSON() {}
}
var typeListSlice = (type, start, end) => {
  type.doc ?? warnPrematureAccess();
  if (start < 0) {
    start = type._length + start;
  }
  if (end < 0) {
    end = type._length + end;
  }
  let len = end - start;
  const cs = [];
  let n = type._start;
  while (n !== null && len > 0) {
    if (n.countable && !n.deleted) {
      const c = n.content.getContent();
      if (c.length <= start) {
        start -= c.length;
      } else {
        for (let i = start;i < c.length && len > 0; i++) {
          cs.push(c[i]);
          len--;
        }
        start = 0;
      }
    }
    n = n.right;
  }
  return cs;
};
var typeListToArray = (type) => {
  type.doc ?? warnPrematureAccess();
  const cs = [];
  let n = type._start;
  while (n !== null) {
    if (n.countable && !n.deleted) {
      const c = n.content.getContent();
      for (let i = 0;i < c.length; i++) {
        cs.push(c[i]);
      }
    }
    n = n.right;
  }
  return cs;
};
var typeListForEach = (type, f) => {
  let index = 0;
  let n = type._start;
  type.doc ?? warnPrematureAccess();
  while (n !== null) {
    if (n.countable && !n.deleted) {
      const c = n.content.getContent();
      for (let i = 0;i < c.length; i++) {
        f(c[i], index++, type);
      }
    }
    n = n.right;
  }
};
var typeListMap = (type, f) => {
  const result = [];
  typeListForEach(type, (c, i) => {
    result.push(f(c, i, type));
  });
  return result;
};
var typeListCreateIterator = (type) => {
  let n = type._start;
  let currentContent = null;
  let currentContentIndex = 0;
  return {
    [Symbol.iterator]() {
      return this;
    },
    next: () => {
      if (currentContent === null) {
        while (n !== null && n.deleted) {
          n = n.right;
        }
        if (n === null) {
          return {
            done: true,
            value: undefined
          };
        }
        currentContent = n.content.getContent();
        currentContentIndex = 0;
        n = n.right;
      }
      const value = currentContent[currentContentIndex++];
      if (currentContent.length <= currentContentIndex) {
        currentContent = null;
      }
      return {
        done: false,
        value
      };
    }
  };
};
var typeListGet = (type, index) => {
  type.doc ?? warnPrematureAccess();
  const marker = findMarker(type, index);
  let n = type._start;
  if (marker !== null) {
    n = marker.p;
    index -= marker.index;
  }
  for (;n !== null; n = n.right) {
    if (!n.deleted && n.countable) {
      if (index < n.length) {
        return n.content.getContent()[index];
      }
      index -= n.length;
    }
  }
};
var typeListInsertGenericsAfter = (transaction, parent, referenceItem, content) => {
  let left = referenceItem;
  const doc = transaction.doc;
  const ownClientId = doc.clientID;
  const store = doc.store;
  const right = referenceItem === null ? parent._start : referenceItem.right;
  let jsonContent = [];
  const packJsonContent = () => {
    if (jsonContent.length > 0) {
      left = new Item(createID(ownClientId, getState(store, ownClientId)), left, left && left.lastId, right, right && right.id, parent, null, new ContentAny(jsonContent));
      left.integrate(transaction, 0);
      jsonContent = [];
    }
  };
  content.forEach((c) => {
    if (c === null) {
      jsonContent.push(c);
    } else {
      switch (c.constructor) {
        case Number:
        case Object:
        case Boolean:
        case Array:
        case String:
          jsonContent.push(c);
          break;
        default:
          packJsonContent();
          switch (c.constructor) {
            case Uint8Array:
            case ArrayBuffer:
              left = new Item(createID(ownClientId, getState(store, ownClientId)), left, left && left.lastId, right, right && right.id, parent, null, new ContentBinary(new Uint8Array(c)));
              left.integrate(transaction, 0);
              break;
            case Doc:
              left = new Item(createID(ownClientId, getState(store, ownClientId)), left, left && left.lastId, right, right && right.id, parent, null, new ContentDoc(c));
              left.integrate(transaction, 0);
              break;
            default:
              if (c instanceof AbstractType) {
                left = new Item(createID(ownClientId, getState(store, ownClientId)), left, left && left.lastId, right, right && right.id, parent, null, new ContentType(c));
                left.integrate(transaction, 0);
              } else {
                throw new Error("Unexpected content type in insert operation");
              }
          }
      }
    }
  });
  packJsonContent();
};
var lengthExceeded = () => create3("Length exceeded!");
var typeListInsertGenerics = (transaction, parent, index, content) => {
  if (index > parent._length) {
    throw lengthExceeded();
  }
  if (index === 0) {
    if (parent._searchMarker) {
      updateMarkerChanges(parent._searchMarker, index, content.length);
    }
    return typeListInsertGenericsAfter(transaction, parent, null, content);
  }
  const startIndex = index;
  const marker = findMarker(parent, index);
  let n = parent._start;
  if (marker !== null) {
    n = marker.p;
    index -= marker.index;
    if (index === 0) {
      n = n.prev;
      index += n && n.countable && !n.deleted ? n.length : 0;
    }
  }
  for (;n !== null; n = n.right) {
    if (!n.deleted && n.countable) {
      if (index <= n.length) {
        if (index < n.length) {
          getItemCleanStart(transaction, createID(n.id.client, n.id.clock + index));
        }
        break;
      }
      index -= n.length;
    }
  }
  if (parent._searchMarker) {
    updateMarkerChanges(parent._searchMarker, startIndex, content.length);
  }
  return typeListInsertGenericsAfter(transaction, parent, n, content);
};
var typeListPushGenerics = (transaction, parent, content) => {
  const marker = (parent._searchMarker || []).reduce((maxMarker, currMarker) => currMarker.index > maxMarker.index ? currMarker : maxMarker, { index: 0, p: parent._start });
  let n = marker.p;
  if (n) {
    while (n.right) {
      n = n.right;
    }
  }
  return typeListInsertGenericsAfter(transaction, parent, n, content);
};
var typeListDelete = (transaction, parent, index, length) => {
  if (length === 0) {
    return;
  }
  const startIndex = index;
  const startLength = length;
  const marker = findMarker(parent, index);
  let n = parent._start;
  if (marker !== null) {
    n = marker.p;
    index -= marker.index;
  }
  for (;n !== null && index > 0; n = n.right) {
    if (!n.deleted && n.countable) {
      if (index < n.length) {
        getItemCleanStart(transaction, createID(n.id.client, n.id.clock + index));
      }
      index -= n.length;
    }
  }
  while (length > 0 && n !== null) {
    if (!n.deleted) {
      if (length < n.length) {
        getItemCleanStart(transaction, createID(n.id.client, n.id.clock + length));
      }
      n.delete(transaction);
      length -= n.length;
    }
    n = n.right;
  }
  if (length > 0) {
    throw lengthExceeded();
  }
  if (parent._searchMarker) {
    updateMarkerChanges(parent._searchMarker, startIndex, -startLength + length);
  }
};
var typeMapDelete = (transaction, parent, key) => {
  const c = parent._map.get(key);
  if (c !== undefined) {
    c.delete(transaction);
  }
};
var typeMapSet = (transaction, parent, key, value) => {
  const left = parent._map.get(key) || null;
  const doc = transaction.doc;
  const ownClientId = doc.clientID;
  let content;
  if (value == null) {
    content = new ContentAny([value]);
  } else {
    switch (value.constructor) {
      case Number:
      case Object:
      case Boolean:
      case Array:
      case String:
      case Date:
      case BigInt:
        content = new ContentAny([value]);
        break;
      case Uint8Array:
        content = new ContentBinary(value);
        break;
      case Doc:
        content = new ContentDoc(value);
        break;
      default:
        if (value instanceof AbstractType) {
          content = new ContentType(value);
        } else {
          throw new Error("Unexpected content type");
        }
    }
  }
  new Item(createID(ownClientId, getState(doc.store, ownClientId)), left, left && left.lastId, null, null, parent, key, content).integrate(transaction, 0);
};
var typeMapGet = (parent, key) => {
  parent.doc ?? warnPrematureAccess();
  const val = parent._map.get(key);
  return val !== undefined && !val.deleted ? val.content.getContent()[val.length - 1] : undefined;
};
var typeMapGetAll = (parent) => {
  const res = {};
  parent.doc ?? warnPrematureAccess();
  parent._map.forEach((value, key) => {
    if (!value.deleted) {
      res[key] = value.content.getContent()[value.length - 1];
    }
  });
  return res;
};
var typeMapHas = (parent, key) => {
  parent.doc ?? warnPrematureAccess();
  const val = parent._map.get(key);
  return val !== undefined && !val.deleted;
};
var typeMapGetAllSnapshot = (parent, snapshot) => {
  const res = {};
  parent._map.forEach((value, key) => {
    let v = value;
    while (v !== null && (!snapshot.sv.has(v.id.client) || v.id.clock >= (snapshot.sv.get(v.id.client) || 0))) {
      v = v.left;
    }
    if (v !== null && isVisible(v, snapshot)) {
      res[key] = v.content.getContent()[v.length - 1];
    }
  });
  return res;
};
var createMapIterator = (type) => {
  type.doc ?? warnPrematureAccess();
  return iteratorFilter(type._map.entries(), (entry) => !entry[1].deleted);
};

class YArrayEvent extends YEvent {
}

class YArray extends AbstractType {
  constructor() {
    super();
    this._prelimContent = [];
    this._searchMarker = [];
  }
  static from(items) {
    const a = new YArray;
    a.push(items);
    return a;
  }
  _integrate(y, item) {
    super._integrate(y, item);
    this.insert(0, this._prelimContent);
    this._prelimContent = null;
  }
  _copy() {
    return new YArray;
  }
  clone() {
    const arr = new YArray;
    arr.insert(0, this.toArray().map((el) => el instanceof AbstractType ? el.clone() : el));
    return arr;
  }
  get length() {
    this.doc ?? warnPrematureAccess();
    return this._length;
  }
  _callObserver(transaction, parentSubs) {
    super._callObserver(transaction, parentSubs);
    callTypeObservers(this, transaction, new YArrayEvent(this, transaction));
  }
  insert(index, content) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeListInsertGenerics(transaction, this, index, content);
      });
    } else {
      this._prelimContent.splice(index, 0, ...content);
    }
  }
  push(content) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeListPushGenerics(transaction, this, content);
      });
    } else {
      this._prelimContent.push(...content);
    }
  }
  unshift(content) {
    this.insert(0, content);
  }
  delete(index, length = 1) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeListDelete(transaction, this, index, length);
      });
    } else {
      this._prelimContent.splice(index, length);
    }
  }
  get(index) {
    return typeListGet(this, index);
  }
  toArray() {
    return typeListToArray(this);
  }
  slice(start = 0, end = this.length) {
    return typeListSlice(this, start, end);
  }
  toJSON() {
    return this.map((c) => c instanceof AbstractType ? c.toJSON() : c);
  }
  map(f) {
    return typeListMap(this, f);
  }
  forEach(f) {
    typeListForEach(this, f);
  }
  [Symbol.iterator]() {
    return typeListCreateIterator(this);
  }
  _write(encoder) {
    encoder.writeTypeRef(YArrayRefID);
  }
}
var readYArray = (_decoder) => new YArray;

class YMapEvent extends YEvent {
  constructor(ymap, transaction, subs) {
    super(ymap, transaction);
    this.keysChanged = subs;
  }
}

class YMap extends AbstractType {
  constructor(entries) {
    super();
    this._prelimContent = null;
    if (entries === undefined) {
      this._prelimContent = new Map;
    } else {
      this._prelimContent = new Map(entries);
    }
  }
  _integrate(y, item) {
    super._integrate(y, item);
    this._prelimContent.forEach((value, key) => {
      this.set(key, value);
    });
    this._prelimContent = null;
  }
  _copy() {
    return new YMap;
  }
  clone() {
    const map = new YMap;
    this.forEach((value, key) => {
      map.set(key, value instanceof AbstractType ? value.clone() : value);
    });
    return map;
  }
  _callObserver(transaction, parentSubs) {
    callTypeObservers(this, transaction, new YMapEvent(this, transaction, parentSubs));
  }
  toJSON() {
    this.doc ?? warnPrematureAccess();
    const map = {};
    this._map.forEach((item, key) => {
      if (!item.deleted) {
        const v = item.content.getContent()[item.length - 1];
        map[key] = v instanceof AbstractType ? v.toJSON() : v;
      }
    });
    return map;
  }
  get size() {
    return [...createMapIterator(this)].length;
  }
  keys() {
    return iteratorMap(createMapIterator(this), (v) => v[0]);
  }
  values() {
    return iteratorMap(createMapIterator(this), (v) => v[1].content.getContent()[v[1].length - 1]);
  }
  entries() {
    return iteratorMap(createMapIterator(this), (v) => [v[0], v[1].content.getContent()[v[1].length - 1]]);
  }
  forEach(f) {
    this.doc ?? warnPrematureAccess();
    this._map.forEach((item, key) => {
      if (!item.deleted) {
        f(item.content.getContent()[item.length - 1], key, this);
      }
    });
  }
  [Symbol.iterator]() {
    return this.entries();
  }
  delete(key) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeMapDelete(transaction, this, key);
      });
    } else {
      this._prelimContent.delete(key);
    }
  }
  set(key, value) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeMapSet(transaction, this, key, value);
      });
    } else {
      this._prelimContent.set(key, value);
    }
    return value;
  }
  get(key) {
    return typeMapGet(this, key);
  }
  has(key) {
    return typeMapHas(this, key);
  }
  clear() {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        this.forEach(function(_value, key, map) {
          typeMapDelete(transaction, map, key);
        });
      });
    } else {
      this._prelimContent.clear();
    }
  }
  _write(encoder) {
    encoder.writeTypeRef(YMapRefID);
  }
}
var readYMap = (_decoder) => new YMap;
var equalAttrs = (a, b) => a === b || typeof a === "object" && typeof b === "object" && a && b && equalFlat(a, b);

class ItemTextListPosition {
  constructor(left, right, index, currentAttributes) {
    this.left = left;
    this.right = right;
    this.index = index;
    this.currentAttributes = currentAttributes;
  }
  forward() {
    if (this.right === null) {
      unexpectedCase();
    }
    switch (this.right.content.constructor) {
      case ContentFormat:
        if (!this.right.deleted) {
          updateCurrentAttributes(this.currentAttributes, this.right.content);
        }
        break;
      default:
        if (!this.right.deleted) {
          this.index += this.right.length;
        }
        break;
    }
    this.left = this.right;
    this.right = this.right.right;
  }
}
var findNextPosition = (transaction, pos, count) => {
  while (pos.right !== null && count > 0) {
    switch (pos.right.content.constructor) {
      case ContentFormat:
        if (!pos.right.deleted) {
          updateCurrentAttributes(pos.currentAttributes, pos.right.content);
        }
        break;
      default:
        if (!pos.right.deleted) {
          if (count < pos.right.length) {
            getItemCleanStart(transaction, createID(pos.right.id.client, pos.right.id.clock + count));
          }
          pos.index += pos.right.length;
          count -= pos.right.length;
        }
        break;
    }
    pos.left = pos.right;
    pos.right = pos.right.right;
  }
  return pos;
};
var findPosition = (transaction, parent, index, useSearchMarker) => {
  const currentAttributes = new Map;
  const marker = useSearchMarker ? findMarker(parent, index) : null;
  if (marker) {
    const pos = new ItemTextListPosition(marker.p.left, marker.p, marker.index, currentAttributes);
    return findNextPosition(transaction, pos, index - marker.index);
  } else {
    const pos = new ItemTextListPosition(null, parent._start, 0, currentAttributes);
    return findNextPosition(transaction, pos, index);
  }
};
var insertNegatedAttributes = (transaction, parent, currPos, negatedAttributes) => {
  while (currPos.right !== null && (currPos.right.deleted === true || currPos.right.content.constructor === ContentFormat && equalAttrs(negatedAttributes.get(currPos.right.content.key), currPos.right.content.value))) {
    if (!currPos.right.deleted) {
      negatedAttributes.delete(currPos.right.content.key);
    }
    currPos.forward();
  }
  const doc = transaction.doc;
  const ownClientId = doc.clientID;
  negatedAttributes.forEach((val, key) => {
    const left = currPos.left;
    const right = currPos.right;
    const nextFormat = new Item(createID(ownClientId, getState(doc.store, ownClientId)), left, left && left.lastId, right, right && right.id, parent, null, new ContentFormat(key, val));
    nextFormat.integrate(transaction, 0);
    currPos.right = nextFormat;
    currPos.forward();
  });
};
var updateCurrentAttributes = (currentAttributes, format) => {
  const { key, value } = format;
  if (value === null) {
    currentAttributes.delete(key);
  } else {
    currentAttributes.set(key, value);
  }
};
var minimizeAttributeChanges = (currPos, attributes) => {
  while (true) {
    if (currPos.right === null) {
      break;
    } else if (currPos.right.deleted || currPos.right.content.constructor === ContentFormat && equalAttrs(attributes[currPos.right.content.key] ?? null, currPos.right.content.value))
      ;
    else {
      break;
    }
    currPos.forward();
  }
};
var insertAttributes = (transaction, parent, currPos, attributes) => {
  const doc = transaction.doc;
  const ownClientId = doc.clientID;
  const negatedAttributes = new Map;
  for (const key in attributes) {
    const val = attributes[key];
    const currentVal = currPos.currentAttributes.get(key) ?? null;
    if (!equalAttrs(currentVal, val)) {
      negatedAttributes.set(key, currentVal);
      const { left, right } = currPos;
      currPos.right = new Item(createID(ownClientId, getState(doc.store, ownClientId)), left, left && left.lastId, right, right && right.id, parent, null, new ContentFormat(key, val));
      currPos.right.integrate(transaction, 0);
      currPos.forward();
    }
  }
  return negatedAttributes;
};
var insertText = (transaction, parent, currPos, text, attributes) => {
  currPos.currentAttributes.forEach((_val, key) => {
    if (attributes[key] === undefined) {
      attributes[key] = null;
    }
  });
  const doc = transaction.doc;
  const ownClientId = doc.clientID;
  minimizeAttributeChanges(currPos, attributes);
  const negatedAttributes = insertAttributes(transaction, parent, currPos, attributes);
  const content = text.constructor === String ? new ContentString(text) : text instanceof AbstractType ? new ContentType(text) : new ContentEmbed(text);
  let { left, right, index } = currPos;
  if (parent._searchMarker) {
    updateMarkerChanges(parent._searchMarker, currPos.index, content.getLength());
  }
  right = new Item(createID(ownClientId, getState(doc.store, ownClientId)), left, left && left.lastId, right, right && right.id, parent, null, content);
  right.integrate(transaction, 0);
  currPos.right = right;
  currPos.index = index;
  currPos.forward();
  insertNegatedAttributes(transaction, parent, currPos, negatedAttributes);
};
var formatText = (transaction, parent, currPos, length, attributes) => {
  const doc = transaction.doc;
  const ownClientId = doc.clientID;
  minimizeAttributeChanges(currPos, attributes);
  const negatedAttributes = insertAttributes(transaction, parent, currPos, attributes);
  iterationLoop:
    while (currPos.right !== null && (length > 0 || negatedAttributes.size > 0 && (currPos.right.deleted || currPos.right.content.constructor === ContentFormat))) {
      if (!currPos.right.deleted) {
        switch (currPos.right.content.constructor) {
          case ContentFormat: {
            const { key, value } = currPos.right.content;
            const attr = attributes[key];
            if (attr !== undefined) {
              if (equalAttrs(attr, value)) {
                negatedAttributes.delete(key);
              } else {
                if (length === 0) {
                  break iterationLoop;
                }
                negatedAttributes.set(key, value);
              }
              currPos.right.delete(transaction);
            } else {
              currPos.currentAttributes.set(key, value);
            }
            break;
          }
          default:
            if (length < currPos.right.length) {
              getItemCleanStart(transaction, createID(currPos.right.id.client, currPos.right.id.clock + length));
            }
            length -= currPos.right.length;
            break;
        }
      }
      currPos.forward();
    }
  if (length > 0) {
    let newlines = "";
    for (;length > 0; length--) {
      newlines += `
`;
    }
    currPos.right = new Item(createID(ownClientId, getState(doc.store, ownClientId)), currPos.left, currPos.left && currPos.left.lastId, currPos.right, currPos.right && currPos.right.id, parent, null, new ContentString(newlines));
    currPos.right.integrate(transaction, 0);
    currPos.forward();
  }
  insertNegatedAttributes(transaction, parent, currPos, negatedAttributes);
};
var cleanupFormattingGap = (transaction, start, curr, startAttributes, currAttributes) => {
  let end = start;
  const endFormats = create();
  while (end && (!end.countable || end.deleted)) {
    if (!end.deleted && end.content.constructor === ContentFormat) {
      const cf = end.content;
      endFormats.set(cf.key, cf);
    }
    end = end.right;
  }
  let cleanups = 0;
  let reachedCurr = false;
  while (start !== end) {
    if (curr === start) {
      reachedCurr = true;
    }
    if (!start.deleted) {
      const content = start.content;
      switch (content.constructor) {
        case ContentFormat: {
          const { key, value } = content;
          const startAttrValue = startAttributes.get(key) ?? null;
          if (endFormats.get(key) !== content || startAttrValue === value) {
            start.delete(transaction);
            cleanups++;
            if (!reachedCurr && (currAttributes.get(key) ?? null) === value && startAttrValue !== value) {
              if (startAttrValue === null) {
                currAttributes.delete(key);
              } else {
                currAttributes.set(key, startAttrValue);
              }
            }
          }
          if (!reachedCurr && !start.deleted) {
            updateCurrentAttributes(currAttributes, content);
          }
          break;
        }
      }
    }
    start = start.right;
  }
  return cleanups;
};
var cleanupContextlessFormattingGap = (transaction, item) => {
  while (item && item.right && (item.right.deleted || !item.right.countable)) {
    item = item.right;
  }
  const attrs = new Set;
  while (item && (item.deleted || !item.countable)) {
    if (!item.deleted && item.content.constructor === ContentFormat) {
      const key = item.content.key;
      if (attrs.has(key)) {
        item.delete(transaction);
      } else {
        attrs.add(key);
      }
    }
    item = item.left;
  }
};
var cleanupYTextFormatting = (type) => {
  let res = 0;
  transact(type.doc, (transaction) => {
    let start = type._start;
    let end = type._start;
    let startAttributes = create();
    const currentAttributes = copy(startAttributes);
    while (end) {
      if (end.deleted === false) {
        switch (end.content.constructor) {
          case ContentFormat:
            updateCurrentAttributes(currentAttributes, end.content);
            break;
          default:
            res += cleanupFormattingGap(transaction, start, end, startAttributes, currentAttributes);
            startAttributes = copy(currentAttributes);
            start = end;
            break;
        }
      }
      end = end.right;
    }
  });
  return res;
};
var cleanupYTextAfterTransaction = (transaction) => {
  const needFullCleanup = new Set;
  const doc = transaction.doc;
  for (const [client, afterClock] of transaction.afterState.entries()) {
    const clock = transaction.beforeState.get(client) || 0;
    if (afterClock === clock) {
      continue;
    }
    iterateStructs(transaction, doc.store.clients.get(client), clock, afterClock, (item) => {
      if (!item.deleted && item.content.constructor === ContentFormat && item.constructor !== GC) {
        needFullCleanup.add(item.parent);
      }
    });
  }
  transact(doc, (t) => {
    iterateDeletedStructs(transaction, transaction.deleteSet, (item) => {
      if (item instanceof GC || !item.parent._hasFormatting || needFullCleanup.has(item.parent)) {
        return;
      }
      const parent = item.parent;
      if (item.content.constructor === ContentFormat) {
        needFullCleanup.add(parent);
      } else {
        cleanupContextlessFormattingGap(t, item);
      }
    });
    for (const yText of needFullCleanup) {
      cleanupYTextFormatting(yText);
    }
  });
};
var deleteText = (transaction, currPos, length) => {
  const startLength = length;
  const startAttrs = copy(currPos.currentAttributes);
  const start = currPos.right;
  while (length > 0 && currPos.right !== null) {
    if (currPos.right.deleted === false) {
      switch (currPos.right.content.constructor) {
        case ContentType:
        case ContentEmbed:
        case ContentString:
          if (length < currPos.right.length) {
            getItemCleanStart(transaction, createID(currPos.right.id.client, currPos.right.id.clock + length));
          }
          length -= currPos.right.length;
          currPos.right.delete(transaction);
          break;
      }
    }
    currPos.forward();
  }
  if (start) {
    cleanupFormattingGap(transaction, start, currPos.right, startAttrs, currPos.currentAttributes);
  }
  const parent = (currPos.left || currPos.right).parent;
  if (parent._searchMarker) {
    updateMarkerChanges(parent._searchMarker, currPos.index, -startLength + length);
  }
  return currPos;
};

class YTextEvent extends YEvent {
  constructor(ytext, transaction, subs) {
    super(ytext, transaction);
    this.childListChanged = false;
    this.keysChanged = new Set;
    subs.forEach((sub) => {
      if (sub === null) {
        this.childListChanged = true;
      } else {
        this.keysChanged.add(sub);
      }
    });
  }
  get changes() {
    if (this._changes === null) {
      const changes = {
        keys: this.keys,
        delta: this.delta,
        added: new Set,
        deleted: new Set
      };
      this._changes = changes;
    }
    return this._changes;
  }
  get delta() {
    if (this._delta === null) {
      const y = this.target.doc;
      const delta = [];
      transact(y, (transaction) => {
        const currentAttributes = new Map;
        const oldAttributes = new Map;
        let item = this.target._start;
        let action = null;
        const attributes = {};
        let insert = "";
        let retain = 0;
        let deleteLen = 0;
        const addOp = () => {
          if (action !== null) {
            let op = null;
            switch (action) {
              case "delete":
                if (deleteLen > 0) {
                  op = { delete: deleteLen };
                }
                deleteLen = 0;
                break;
              case "insert":
                if (typeof insert === "object" || insert.length > 0) {
                  op = { insert };
                  if (currentAttributes.size > 0) {
                    op.attributes = {};
                    currentAttributes.forEach((value, key) => {
                      if (value !== null) {
                        op.attributes[key] = value;
                      }
                    });
                  }
                }
                insert = "";
                break;
              case "retain":
                if (retain > 0) {
                  op = { retain };
                  if (!isEmpty2(attributes)) {
                    op.attributes = assign({}, attributes);
                  }
                }
                retain = 0;
                break;
            }
            if (op)
              delta.push(op);
            action = null;
          }
        };
        while (item !== null) {
          switch (item.content.constructor) {
            case ContentType:
            case ContentEmbed:
              if (this.adds(item)) {
                if (!this.deletes(item)) {
                  addOp();
                  action = "insert";
                  insert = item.content.getContent()[0];
                  addOp();
                }
              } else if (this.deletes(item)) {
                if (action !== "delete") {
                  addOp();
                  action = "delete";
                }
                deleteLen += 1;
              } else if (!item.deleted) {
                if (action !== "retain") {
                  addOp();
                  action = "retain";
                }
                retain += 1;
              }
              break;
            case ContentString:
              if (this.adds(item)) {
                if (!this.deletes(item)) {
                  if (action !== "insert") {
                    addOp();
                    action = "insert";
                  }
                  insert += item.content.str;
                }
              } else if (this.deletes(item)) {
                if (action !== "delete") {
                  addOp();
                  action = "delete";
                }
                deleteLen += item.length;
              } else if (!item.deleted) {
                if (action !== "retain") {
                  addOp();
                  action = "retain";
                }
                retain += item.length;
              }
              break;
            case ContentFormat: {
              const { key, value } = item.content;
              if (this.adds(item)) {
                if (!this.deletes(item)) {
                  const curVal = currentAttributes.get(key) ?? null;
                  if (!equalAttrs(curVal, value)) {
                    if (action === "retain") {
                      addOp();
                    }
                    if (equalAttrs(value, oldAttributes.get(key) ?? null)) {
                      delete attributes[key];
                    } else {
                      attributes[key] = value;
                    }
                  } else if (value !== null) {
                    item.delete(transaction);
                  }
                }
              } else if (this.deletes(item)) {
                oldAttributes.set(key, value);
                const curVal = currentAttributes.get(key) ?? null;
                if (!equalAttrs(curVal, value)) {
                  if (action === "retain") {
                    addOp();
                  }
                  attributes[key] = curVal;
                }
              } else if (!item.deleted) {
                oldAttributes.set(key, value);
                const attr = attributes[key];
                if (attr !== undefined) {
                  if (!equalAttrs(attr, value)) {
                    if (action === "retain") {
                      addOp();
                    }
                    if (value === null) {
                      delete attributes[key];
                    } else {
                      attributes[key] = value;
                    }
                  } else if (attr !== null) {
                    item.delete(transaction);
                  }
                }
              }
              if (!item.deleted) {
                if (action === "insert") {
                  addOp();
                }
                updateCurrentAttributes(currentAttributes, item.content);
              }
              break;
            }
          }
          item = item.right;
        }
        addOp();
        while (delta.length > 0) {
          const lastOp = delta[delta.length - 1];
          if (lastOp.retain !== undefined && lastOp.attributes === undefined) {
            delta.pop();
          } else {
            break;
          }
        }
      });
      this._delta = delta;
    }
    return this._delta;
  }
}

class YText extends AbstractType {
  constructor(string) {
    super();
    this._pending = string !== undefined ? [() => this.insert(0, string)] : [];
    this._searchMarker = [];
    this._hasFormatting = false;
  }
  get length() {
    this.doc ?? warnPrematureAccess();
    return this._length;
  }
  _integrate(y, item) {
    super._integrate(y, item);
    try {
      this._pending.forEach((f) => f());
    } catch (e) {
      console.error(e);
    }
    this._pending = null;
  }
  _copy() {
    return new YText;
  }
  clone() {
    const text = new YText;
    text.applyDelta(this.toDelta());
    return text;
  }
  _callObserver(transaction, parentSubs) {
    super._callObserver(transaction, parentSubs);
    const event = new YTextEvent(this, transaction, parentSubs);
    callTypeObservers(this, transaction, event);
    if (!transaction.local && this._hasFormatting) {
      transaction._needFormattingCleanup = true;
    }
  }
  toString() {
    this.doc ?? warnPrematureAccess();
    let str = "";
    let n = this._start;
    while (n !== null) {
      if (!n.deleted && n.countable && n.content.constructor === ContentString) {
        str += n.content.str;
      }
      n = n.right;
    }
    return str;
  }
  toJSON() {
    return this.toString();
  }
  applyDelta(delta, { sanitize = true } = {}) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        const currPos = new ItemTextListPosition(null, this._start, 0, new Map);
        for (let i = 0;i < delta.length; i++) {
          const op = delta[i];
          if (op.insert !== undefined) {
            const ins = !sanitize && typeof op.insert === "string" && i === delta.length - 1 && currPos.right === null && op.insert.slice(-1) === `
` ? op.insert.slice(0, -1) : op.insert;
            if (typeof ins !== "string" || ins.length > 0) {
              insertText(transaction, this, currPos, ins, op.attributes || {});
            }
          } else if (op.retain !== undefined) {
            formatText(transaction, this, currPos, op.retain, op.attributes || {});
          } else if (op.delete !== undefined) {
            deleteText(transaction, currPos, op.delete);
          }
        }
      });
    } else {
      this._pending.push(() => this.applyDelta(delta));
    }
  }
  toDelta(snapshot, prevSnapshot, computeYChange) {
    this.doc ?? warnPrematureAccess();
    const ops = [];
    const currentAttributes = new Map;
    const doc = this.doc;
    let str = "";
    let n = this._start;
    function packStr() {
      if (str.length > 0) {
        const attributes = {};
        let addAttributes = false;
        currentAttributes.forEach((value, key) => {
          addAttributes = true;
          attributes[key] = value;
        });
        const op = { insert: str };
        if (addAttributes) {
          op.attributes = attributes;
        }
        ops.push(op);
        str = "";
      }
    }
    const computeDelta = () => {
      while (n !== null) {
        if (isVisible(n, snapshot) || prevSnapshot !== undefined && isVisible(n, prevSnapshot)) {
          switch (n.content.constructor) {
            case ContentString: {
              const cur = currentAttributes.get("ychange");
              if (snapshot !== undefined && !isVisible(n, snapshot)) {
                if (cur === undefined || cur.user !== n.id.client || cur.type !== "removed") {
                  packStr();
                  currentAttributes.set("ychange", computeYChange ? computeYChange("removed", n.id) : { type: "removed" });
                }
              } else if (prevSnapshot !== undefined && !isVisible(n, prevSnapshot)) {
                if (cur === undefined || cur.user !== n.id.client || cur.type !== "added") {
                  packStr();
                  currentAttributes.set("ychange", computeYChange ? computeYChange("added", n.id) : { type: "added" });
                }
              } else if (cur !== undefined) {
                packStr();
                currentAttributes.delete("ychange");
              }
              str += n.content.str;
              break;
            }
            case ContentType:
            case ContentEmbed: {
              packStr();
              const op = {
                insert: n.content.getContent()[0]
              };
              if (currentAttributes.size > 0) {
                const attrs = {};
                op.attributes = attrs;
                currentAttributes.forEach((value, key) => {
                  attrs[key] = value;
                });
              }
              ops.push(op);
              break;
            }
            case ContentFormat:
              if (isVisible(n, snapshot)) {
                packStr();
                updateCurrentAttributes(currentAttributes, n.content);
              }
              break;
          }
        }
        n = n.right;
      }
      packStr();
    };
    if (snapshot || prevSnapshot) {
      transact(doc, (transaction) => {
        if (snapshot) {
          splitSnapshotAffectedStructs(transaction, snapshot);
        }
        if (prevSnapshot) {
          splitSnapshotAffectedStructs(transaction, prevSnapshot);
        }
        computeDelta();
      }, "cleanup");
    } else {
      computeDelta();
    }
    return ops;
  }
  insert(index, text, attributes) {
    if (text.length <= 0) {
      return;
    }
    const y = this.doc;
    if (y !== null) {
      transact(y, (transaction) => {
        const pos = findPosition(transaction, this, index, !attributes);
        if (!attributes) {
          attributes = {};
          pos.currentAttributes.forEach((v, k) => {
            attributes[k] = v;
          });
        }
        insertText(transaction, this, pos, text, attributes);
      });
    } else {
      this._pending.push(() => this.insert(index, text, attributes));
    }
  }
  insertEmbed(index, embed, attributes) {
    const y = this.doc;
    if (y !== null) {
      transact(y, (transaction) => {
        const pos = findPosition(transaction, this, index, !attributes);
        insertText(transaction, this, pos, embed, attributes || {});
      });
    } else {
      this._pending.push(() => this.insertEmbed(index, embed, attributes || {}));
    }
  }
  delete(index, length) {
    if (length === 0) {
      return;
    }
    const y = this.doc;
    if (y !== null) {
      transact(y, (transaction) => {
        deleteText(transaction, findPosition(transaction, this, index, true), length);
      });
    } else {
      this._pending.push(() => this.delete(index, length));
    }
  }
  format(index, length, attributes) {
    if (length === 0) {
      return;
    }
    const y = this.doc;
    if (y !== null) {
      transact(y, (transaction) => {
        const pos = findPosition(transaction, this, index, false);
        if (pos.right === null) {
          return;
        }
        formatText(transaction, this, pos, length, attributes);
      });
    } else {
      this._pending.push(() => this.format(index, length, attributes));
    }
  }
  removeAttribute(attributeName) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeMapDelete(transaction, this, attributeName);
      });
    } else {
      this._pending.push(() => this.removeAttribute(attributeName));
    }
  }
  setAttribute(attributeName, attributeValue) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeMapSet(transaction, this, attributeName, attributeValue);
      });
    } else {
      this._pending.push(() => this.setAttribute(attributeName, attributeValue));
    }
  }
  getAttribute(attributeName) {
    return typeMapGet(this, attributeName);
  }
  getAttributes() {
    return typeMapGetAll(this);
  }
  _write(encoder) {
    encoder.writeTypeRef(YTextRefID);
  }
}
var readYText = (_decoder) => new YText;

class YXmlTreeWalker {
  constructor(root, f = () => true) {
    this._filter = f;
    this._root = root;
    this._currentNode = root._start;
    this._firstCall = true;
    root.doc ?? warnPrematureAccess();
  }
  [Symbol.iterator]() {
    return this;
  }
  next() {
    let n = this._currentNode;
    let type = n && n.content && n.content.type;
    if (n !== null && (!this._firstCall || n.deleted || !this._filter(type))) {
      do {
        type = n.content.type;
        if (!n.deleted && (type.constructor === YXmlElement || type.constructor === YXmlFragment) && type._start !== null) {
          n = type._start;
        } else {
          while (n !== null) {
            const nxt = n.next;
            if (nxt !== null) {
              n = nxt;
              break;
            } else if (n.parent === this._root) {
              n = null;
            } else {
              n = n.parent._item;
            }
          }
        }
      } while (n !== null && (n.deleted || !this._filter(n.content.type)));
    }
    this._firstCall = false;
    if (n === null) {
      return { value: undefined, done: true };
    }
    this._currentNode = n;
    return { value: n.content.type, done: false };
  }
}

class YXmlFragment extends AbstractType {
  constructor() {
    super();
    this._prelimContent = [];
  }
  get firstChild() {
    const first = this._first;
    return first ? first.content.getContent()[0] : null;
  }
  _integrate(y, item) {
    super._integrate(y, item);
    this.insert(0, this._prelimContent);
    this._prelimContent = null;
  }
  _copy() {
    return new YXmlFragment;
  }
  clone() {
    const el = new YXmlFragment;
    el.insert(0, this.toArray().map((item) => item instanceof AbstractType ? item.clone() : item));
    return el;
  }
  get length() {
    this.doc ?? warnPrematureAccess();
    return this._prelimContent === null ? this._length : this._prelimContent.length;
  }
  createTreeWalker(filter) {
    return new YXmlTreeWalker(this, filter);
  }
  querySelector(query) {
    query = query.toUpperCase();
    const iterator = new YXmlTreeWalker(this, (element) => element.nodeName && element.nodeName.toUpperCase() === query);
    const next = iterator.next();
    if (next.done) {
      return null;
    } else {
      return next.value;
    }
  }
  querySelectorAll(query) {
    query = query.toUpperCase();
    return from(new YXmlTreeWalker(this, (element) => element.nodeName && element.nodeName.toUpperCase() === query));
  }
  _callObserver(transaction, parentSubs) {
    callTypeObservers(this, transaction, new YXmlEvent(this, parentSubs, transaction));
  }
  toString() {
    return typeListMap(this, (xml) => xml.toString()).join("");
  }
  toJSON() {
    return this.toString();
  }
  toDOM(_document = document, hooks = {}, binding) {
    const fragment = _document.createDocumentFragment();
    if (binding !== undefined) {
      binding._createAssociation(fragment, this);
    }
    typeListForEach(this, (xmlType) => {
      fragment.insertBefore(xmlType.toDOM(_document, hooks, binding), null);
    });
    return fragment;
  }
  insert(index, content) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeListInsertGenerics(transaction, this, index, content);
      });
    } else {
      this._prelimContent.splice(index, 0, ...content);
    }
  }
  insertAfter(ref, content) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        const refItem = ref && ref instanceof AbstractType ? ref._item : ref;
        typeListInsertGenericsAfter(transaction, this, refItem, content);
      });
    } else {
      const pc = this._prelimContent;
      const index = ref === null ? 0 : pc.findIndex((el) => el === ref) + 1;
      if (index === 0 && ref !== null) {
        throw create3("Reference item not found");
      }
      pc.splice(index, 0, ...content);
    }
  }
  delete(index, length = 1) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeListDelete(transaction, this, index, length);
      });
    } else {
      this._prelimContent.splice(index, length);
    }
  }
  toArray() {
    return typeListToArray(this);
  }
  push(content) {
    this.insert(this.length, content);
  }
  unshift(content) {
    this.insert(0, content);
  }
  get(index) {
    return typeListGet(this, index);
  }
  slice(start = 0, end = this.length) {
    return typeListSlice(this, start, end);
  }
  forEach(f) {
    typeListForEach(this, f);
  }
  _write(encoder) {
    encoder.writeTypeRef(YXmlFragmentRefID);
  }
}
var readYXmlFragment = (_decoder) => new YXmlFragment;

class YXmlElement extends YXmlFragment {
  constructor(nodeName = "UNDEFINED") {
    super();
    this.nodeName = nodeName;
    this._prelimAttrs = new Map;
  }
  get nextSibling() {
    const n = this._item ? this._item.next : null;
    return n ? n.content.type : null;
  }
  get prevSibling() {
    const n = this._item ? this._item.prev : null;
    return n ? n.content.type : null;
  }
  _integrate(y, item) {
    super._integrate(y, item);
    this._prelimAttrs.forEach((value, key) => {
      this.setAttribute(key, value);
    });
    this._prelimAttrs = null;
  }
  _copy() {
    return new YXmlElement(this.nodeName);
  }
  clone() {
    const el = new YXmlElement(this.nodeName);
    const attrs = this.getAttributes();
    forEach(attrs, (value, key) => {
      el.setAttribute(key, value);
    });
    el.insert(0, this.toArray().map((v) => v instanceof AbstractType ? v.clone() : v));
    return el;
  }
  toString() {
    const attrs = this.getAttributes();
    const stringBuilder = [];
    const keys = [];
    for (const key in attrs) {
      keys.push(key);
    }
    keys.sort();
    const keysLen = keys.length;
    for (let i = 0;i < keysLen; i++) {
      const key = keys[i];
      stringBuilder.push(key + '="' + attrs[key] + '"');
    }
    const nodeName = this.nodeName.toLocaleLowerCase();
    const attrsString = stringBuilder.length > 0 ? " " + stringBuilder.join(" ") : "";
    return `<${nodeName}${attrsString}>${super.toString()}</${nodeName}>`;
  }
  removeAttribute(attributeName) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeMapDelete(transaction, this, attributeName);
      });
    } else {
      this._prelimAttrs.delete(attributeName);
    }
  }
  setAttribute(attributeName, attributeValue) {
    if (this.doc !== null) {
      transact(this.doc, (transaction) => {
        typeMapSet(transaction, this, attributeName, attributeValue);
      });
    } else {
      this._prelimAttrs.set(attributeName, attributeValue);
    }
  }
  getAttribute(attributeName) {
    return typeMapGet(this, attributeName);
  }
  hasAttribute(attributeName) {
    return typeMapHas(this, attributeName);
  }
  getAttributes(snapshot) {
    return snapshot ? typeMapGetAllSnapshot(this, snapshot) : typeMapGetAll(this);
  }
  toDOM(_document = document, hooks = {}, binding) {
    const dom = _document.createElement(this.nodeName);
    const attrs = this.getAttributes();
    for (const key in attrs) {
      const value = attrs[key];
      if (typeof value === "string") {
        dom.setAttribute(key, value);
      }
    }
    typeListForEach(this, (yxml) => {
      dom.appendChild(yxml.toDOM(_document, hooks, binding));
    });
    if (binding !== undefined) {
      binding._createAssociation(dom, this);
    }
    return dom;
  }
  _write(encoder) {
    encoder.writeTypeRef(YXmlElementRefID);
    encoder.writeKey(this.nodeName);
  }
}
var readYXmlElement = (decoder) => new YXmlElement(decoder.readKey());

class YXmlEvent extends YEvent {
  constructor(target, subs, transaction) {
    super(target, transaction);
    this.childListChanged = false;
    this.attributesChanged = new Set;
    subs.forEach((sub) => {
      if (sub === null) {
        this.childListChanged = true;
      } else {
        this.attributesChanged.add(sub);
      }
    });
  }
}

class YXmlHook extends YMap {
  constructor(hookName) {
    super();
    this.hookName = hookName;
  }
  _copy() {
    return new YXmlHook(this.hookName);
  }
  clone() {
    const el = new YXmlHook(this.hookName);
    this.forEach((value, key) => {
      el.set(key, value);
    });
    return el;
  }
  toDOM(_document = document, hooks = {}, binding) {
    const hook = hooks[this.hookName];
    let dom;
    if (hook !== undefined) {
      dom = hook.createDom(this);
    } else {
      dom = document.createElement(this.hookName);
    }
    dom.setAttribute("data-yjs-hook", this.hookName);
    if (binding !== undefined) {
      binding._createAssociation(dom, this);
    }
    return dom;
  }
  _write(encoder) {
    encoder.writeTypeRef(YXmlHookRefID);
    encoder.writeKey(this.hookName);
  }
}
var readYXmlHook = (decoder) => new YXmlHook(decoder.readKey());

class YXmlText extends YText {
  get nextSibling() {
    const n = this._item ? this._item.next : null;
    return n ? n.content.type : null;
  }
  get prevSibling() {
    const n = this._item ? this._item.prev : null;
    return n ? n.content.type : null;
  }
  _copy() {
    return new YXmlText;
  }
  clone() {
    const text = new YXmlText;
    text.applyDelta(this.toDelta());
    return text;
  }
  toDOM(_document = document, hooks, binding) {
    const dom = _document.createTextNode(this.toString());
    if (binding !== undefined) {
      binding._createAssociation(dom, this);
    }
    return dom;
  }
  toString() {
    return this.toDelta().map((delta) => {
      const nestedNodes = [];
      for (const nodeName in delta.attributes) {
        const attrs = [];
        for (const key in delta.attributes[nodeName]) {
          attrs.push({ key, value: delta.attributes[nodeName][key] });
        }
        attrs.sort((a, b) => a.key < b.key ? -1 : 1);
        nestedNodes.push({ nodeName, attrs });
      }
      nestedNodes.sort((a, b) => a.nodeName < b.nodeName ? -1 : 1);
      let str = "";
      for (let i = 0;i < nestedNodes.length; i++) {
        const node = nestedNodes[i];
        str += `<${node.nodeName}`;
        for (let j = 0;j < node.attrs.length; j++) {
          const attr = node.attrs[j];
          str += ` ${attr.key}="${attr.value}"`;
        }
        str += ">";
      }
      str += delta.insert;
      for (let i = nestedNodes.length - 1;i >= 0; i--) {
        str += `</${nestedNodes[i].nodeName}>`;
      }
      return str;
    }).join("");
  }
  toJSON() {
    return this.toString();
  }
  _write(encoder) {
    encoder.writeTypeRef(YXmlTextRefID);
  }
}
var readYXmlText = (decoder) => new YXmlText;

class AbstractStruct {
  constructor(id, length) {
    this.id = id;
    this.length = length;
  }
  get deleted() {
    throw methodUnimplemented();
  }
  mergeWith(right) {
    return false;
  }
  write(encoder, offset, encodingRef) {
    throw methodUnimplemented();
  }
  integrate(transaction, offset) {
    throw methodUnimplemented();
  }
}
var structGCRefNumber = 0;

class GC extends AbstractStruct {
  get deleted() {
    return true;
  }
  delete() {}
  mergeWith(right) {
    if (this.constructor !== right.constructor) {
      return false;
    }
    this.length += right.length;
    return true;
  }
  integrate(transaction, offset) {
    if (offset > 0) {
      this.id.clock += offset;
      this.length -= offset;
    }
    addStruct(transaction.doc.store, this);
  }
  write(encoder, offset) {
    encoder.writeInfo(structGCRefNumber);
    encoder.writeLen(this.length - offset);
  }
  getMissing(transaction, store) {
    return null;
  }
}

class ContentBinary {
  constructor(content) {
    this.content = content;
  }
  getLength() {
    return 1;
  }
  getContent() {
    return [this.content];
  }
  isCountable() {
    return true;
  }
  copy() {
    return new ContentBinary(this.content);
  }
  splice(offset) {
    throw methodUnimplemented();
  }
  mergeWith(right) {
    return false;
  }
  integrate(transaction, item) {}
  delete(transaction) {}
  gc(store) {}
  write(encoder, offset) {
    encoder.writeBuf(this.content);
  }
  getRef() {
    return 3;
  }
}
var readContentBinary = (decoder) => new ContentBinary(decoder.readBuf());

class ContentDeleted {
  constructor(len) {
    this.len = len;
  }
  getLength() {
    return this.len;
  }
  getContent() {
    return [];
  }
  isCountable() {
    return false;
  }
  copy() {
    return new ContentDeleted(this.len);
  }
  splice(offset) {
    const right = new ContentDeleted(this.len - offset);
    this.len = offset;
    return right;
  }
  mergeWith(right) {
    this.len += right.len;
    return true;
  }
  integrate(transaction, item) {
    addToDeleteSet(transaction.deleteSet, item.id.client, item.id.clock, this.len);
    item.markDeleted();
  }
  delete(transaction) {}
  gc(store) {}
  write(encoder, offset) {
    encoder.writeLen(this.len - offset);
  }
  getRef() {
    return 1;
  }
}
var readContentDeleted = (decoder) => new ContentDeleted(decoder.readLen());
var createDocFromOpts = (guid, opts) => new Doc({ guid, ...opts, shouldLoad: opts.shouldLoad || opts.autoLoad || false });

class ContentDoc {
  constructor(doc) {
    if (doc._item) {
      console.error("This document was already integrated as a sub-document. You should create a second instance instead with the same guid.");
    }
    this.doc = doc;
    const opts = {};
    this.opts = opts;
    if (!doc.gc) {
      opts.gc = false;
    }
    if (doc.autoLoad) {
      opts.autoLoad = true;
    }
    if (doc.meta !== null) {
      opts.meta = doc.meta;
    }
  }
  getLength() {
    return 1;
  }
  getContent() {
    return [this.doc];
  }
  isCountable() {
    return true;
  }
  copy() {
    return new ContentDoc(createDocFromOpts(this.doc.guid, this.opts));
  }
  splice(offset) {
    throw methodUnimplemented();
  }
  mergeWith(right) {
    return false;
  }
  integrate(transaction, item) {
    this.doc._item = item;
    transaction.subdocsAdded.add(this.doc);
    if (this.doc.shouldLoad) {
      transaction.subdocsLoaded.add(this.doc);
    }
  }
  delete(transaction) {
    if (transaction.subdocsAdded.has(this.doc)) {
      transaction.subdocsAdded.delete(this.doc);
    } else {
      transaction.subdocsRemoved.add(this.doc);
    }
  }
  gc(store) {}
  write(encoder, offset) {
    encoder.writeString(this.doc.guid);
    encoder.writeAny(this.opts);
  }
  getRef() {
    return 9;
  }
}
var readContentDoc = (decoder) => new ContentDoc(createDocFromOpts(decoder.readString(), decoder.readAny()));

class ContentEmbed {
  constructor(embed) {
    this.embed = embed;
  }
  getLength() {
    return 1;
  }
  getContent() {
    return [this.embed];
  }
  isCountable() {
    return true;
  }
  copy() {
    return new ContentEmbed(this.embed);
  }
  splice(offset) {
    throw methodUnimplemented();
  }
  mergeWith(right) {
    return false;
  }
  integrate(transaction, item) {}
  delete(transaction) {}
  gc(store) {}
  write(encoder, offset) {
    encoder.writeJSON(this.embed);
  }
  getRef() {
    return 5;
  }
}
var readContentEmbed = (decoder) => new ContentEmbed(decoder.readJSON());

class ContentFormat {
  constructor(key, value) {
    this.key = key;
    this.value = value;
  }
  getLength() {
    return 1;
  }
  getContent() {
    return [];
  }
  isCountable() {
    return false;
  }
  copy() {
    return new ContentFormat(this.key, this.value);
  }
  splice(_offset) {
    throw methodUnimplemented();
  }
  mergeWith(_right) {
    return false;
  }
  integrate(_transaction, item) {
    const p = item.parent;
    p._searchMarker = null;
    p._hasFormatting = true;
  }
  delete(transaction) {}
  gc(store) {}
  write(encoder, offset) {
    encoder.writeKey(this.key);
    encoder.writeJSON(this.value);
  }
  getRef() {
    return 6;
  }
}
var readContentFormat = (decoder) => new ContentFormat(decoder.readKey(), decoder.readJSON());

class ContentJSON {
  constructor(arr) {
    this.arr = arr;
  }
  getLength() {
    return this.arr.length;
  }
  getContent() {
    return this.arr;
  }
  isCountable() {
    return true;
  }
  copy() {
    return new ContentJSON(this.arr);
  }
  splice(offset) {
    const right = new ContentJSON(this.arr.slice(offset));
    this.arr = this.arr.slice(0, offset);
    return right;
  }
  mergeWith(right) {
    this.arr = this.arr.concat(right.arr);
    return true;
  }
  integrate(transaction, item) {}
  delete(transaction) {}
  gc(store) {}
  write(encoder, offset) {
    const len = this.arr.length;
    encoder.writeLen(len - offset);
    for (let i = offset;i < len; i++) {
      const c = this.arr[i];
      encoder.writeString(c === undefined ? "undefined" : JSON.stringify(c));
    }
  }
  getRef() {
    return 2;
  }
}
var readContentJSON = (decoder) => {
  const len = decoder.readLen();
  const cs = [];
  for (let i = 0;i < len; i++) {
    const c = decoder.readString();
    if (c === "undefined") {
      cs.push(undefined);
    } else {
      cs.push(JSON.parse(c));
    }
  }
  return new ContentJSON(cs);
};
var isDevMode = getVariable("node_env") === "development";

class ContentAny {
  constructor(arr) {
    this.arr = arr;
    isDevMode && deepFreeze2(arr);
  }
  getLength() {
    return this.arr.length;
  }
  getContent() {
    return this.arr;
  }
  isCountable() {
    return true;
  }
  copy() {
    return new ContentAny(this.arr);
  }
  splice(offset) {
    const right = new ContentAny(this.arr.slice(offset));
    this.arr = this.arr.slice(0, offset);
    return right;
  }
  mergeWith(right) {
    this.arr = this.arr.concat(right.arr);
    return true;
  }
  integrate(transaction, item) {}
  delete(transaction) {}
  gc(store) {}
  write(encoder, offset) {
    const len = this.arr.length;
    encoder.writeLen(len - offset);
    for (let i = offset;i < len; i++) {
      const c = this.arr[i];
      encoder.writeAny(c);
    }
  }
  getRef() {
    return 8;
  }
}
var readContentAny = (decoder) => {
  const len = decoder.readLen();
  const cs = [];
  for (let i = 0;i < len; i++) {
    cs.push(decoder.readAny());
  }
  return new ContentAny(cs);
};

class ContentString {
  constructor(str) {
    this.str = str;
  }
  getLength() {
    return this.str.length;
  }
  getContent() {
    return this.str.split("");
  }
  isCountable() {
    return true;
  }
  copy() {
    return new ContentString(this.str);
  }
  splice(offset) {
    const right = new ContentString(this.str.slice(offset));
    this.str = this.str.slice(0, offset);
    const firstCharCode = this.str.charCodeAt(offset - 1);
    if (firstCharCode >= 55296 && firstCharCode <= 56319) {
      this.str = this.str.slice(0, offset - 1) + "�";
      right.str = "�" + right.str.slice(1);
    }
    return right;
  }
  mergeWith(right) {
    this.str += right.str;
    return true;
  }
  integrate(transaction, item) {}
  delete(transaction) {}
  gc(store) {}
  write(encoder, offset) {
    encoder.writeString(offset === 0 ? this.str : this.str.slice(offset));
  }
  getRef() {
    return 4;
  }
}
var readContentString = (decoder) => new ContentString(decoder.readString());
var typeRefs = [
  readYArray,
  readYMap,
  readYText,
  readYXmlElement,
  readYXmlFragment,
  readYXmlHook,
  readYXmlText
];
var YArrayRefID = 0;
var YMapRefID = 1;
var YTextRefID = 2;
var YXmlElementRefID = 3;
var YXmlFragmentRefID = 4;
var YXmlHookRefID = 5;
var YXmlTextRefID = 6;

class ContentType {
  constructor(type) {
    this.type = type;
  }
  getLength() {
    return 1;
  }
  getContent() {
    return [this.type];
  }
  isCountable() {
    return true;
  }
  copy() {
    return new ContentType(this.type._copy());
  }
  splice(offset) {
    throw methodUnimplemented();
  }
  mergeWith(right) {
    return false;
  }
  integrate(transaction, item) {
    this.type._integrate(transaction.doc, item);
  }
  delete(transaction) {
    let item = this.type._start;
    while (item !== null) {
      if (!item.deleted) {
        item.delete(transaction);
      } else if (item.id.clock < (transaction.beforeState.get(item.id.client) || 0)) {
        transaction._mergeStructs.push(item);
      }
      item = item.right;
    }
    this.type._map.forEach((item) => {
      if (!item.deleted) {
        item.delete(transaction);
      } else if (item.id.clock < (transaction.beforeState.get(item.id.client) || 0)) {
        transaction._mergeStructs.push(item);
      }
    });
    transaction.changed.delete(this.type);
  }
  gc(store) {
    let item = this.type._start;
    while (item !== null) {
      item.gc(store, true);
      item = item.right;
    }
    this.type._start = null;
    this.type._map.forEach((item) => {
      while (item !== null) {
        item.gc(store, true);
        item = item.left;
      }
    });
    this.type._map = new Map;
  }
  write(encoder, offset) {
    this.type._write(encoder);
  }
  getRef() {
    return 7;
  }
}
var readContentType = (decoder) => new ContentType(typeRefs[decoder.readTypeRef()](decoder));
var splitItem = (transaction, leftItem, diff) => {
  const { client, clock } = leftItem.id;
  const rightItem = new Item(createID(client, clock + diff), leftItem, createID(client, clock + diff - 1), leftItem.right, leftItem.rightOrigin, leftItem.parent, leftItem.parentSub, leftItem.content.splice(diff));
  if (leftItem.deleted) {
    rightItem.markDeleted();
  }
  if (leftItem.keep) {
    rightItem.keep = true;
  }
  if (leftItem.redone !== null) {
    rightItem.redone = createID(leftItem.redone.client, leftItem.redone.clock + diff);
  }
  leftItem.right = rightItem;
  if (rightItem.right !== null) {
    rightItem.right.left = rightItem;
  }
  transaction._mergeStructs.push(rightItem);
  if (rightItem.parentSub !== null && rightItem.right === null) {
    rightItem.parent._map.set(rightItem.parentSub, rightItem);
  }
  leftItem.length = diff;
  return rightItem;
};
class Item extends AbstractStruct {
  constructor(id, left, origin, right, rightOrigin, parent, parentSub, content) {
    super(id, content.getLength());
    this.origin = origin;
    this.left = left;
    this.right = right;
    this.rightOrigin = rightOrigin;
    this.parent = parent;
    this.parentSub = parentSub;
    this.redone = null;
    this.content = content;
    this.info = this.content.isCountable() ? BIT2 : 0;
  }
  set marker(isMarked) {
    if ((this.info & BIT4) > 0 !== isMarked) {
      this.info ^= BIT4;
    }
  }
  get marker() {
    return (this.info & BIT4) > 0;
  }
  get keep() {
    return (this.info & BIT1) > 0;
  }
  set keep(doKeep) {
    if (this.keep !== doKeep) {
      this.info ^= BIT1;
    }
  }
  get countable() {
    return (this.info & BIT2) > 0;
  }
  get deleted() {
    return (this.info & BIT3) > 0;
  }
  set deleted(doDelete) {
    if (this.deleted !== doDelete) {
      this.info ^= BIT3;
    }
  }
  markDeleted() {
    this.info |= BIT3;
  }
  getMissing(transaction, store) {
    if (this.origin && this.origin.client !== this.id.client && this.origin.clock >= getState(store, this.origin.client)) {
      return this.origin.client;
    }
    if (this.rightOrigin && this.rightOrigin.client !== this.id.client && this.rightOrigin.clock >= getState(store, this.rightOrigin.client)) {
      return this.rightOrigin.client;
    }
    if (this.parent && this.parent.constructor === ID && this.id.client !== this.parent.client && this.parent.clock >= getState(store, this.parent.client)) {
      return this.parent.client;
    }
    if (this.origin) {
      this.left = getItemCleanEnd(transaction, store, this.origin);
      this.origin = this.left.lastId;
    }
    if (this.rightOrigin) {
      this.right = getItemCleanStart(transaction, this.rightOrigin);
      this.rightOrigin = this.right.id;
    }
    if (this.left && this.left.constructor === GC || this.right && this.right.constructor === GC) {
      this.parent = null;
    } else if (!this.parent) {
      if (this.left && this.left.constructor === Item) {
        this.parent = this.left.parent;
        this.parentSub = this.left.parentSub;
      } else if (this.right && this.right.constructor === Item) {
        this.parent = this.right.parent;
        this.parentSub = this.right.parentSub;
      }
    } else if (this.parent.constructor === ID) {
      const parentItem = getItem(store, this.parent);
      if (parentItem.constructor === GC) {
        this.parent = null;
      } else {
        this.parent = parentItem.content.type;
      }
    }
    return null;
  }
  integrate(transaction, offset) {
    if (offset > 0) {
      this.id.clock += offset;
      this.left = getItemCleanEnd(transaction, transaction.doc.store, createID(this.id.client, this.id.clock - 1));
      this.origin = this.left.lastId;
      this.content = this.content.splice(offset);
      this.length -= offset;
    }
    if (this.parent) {
      if (!this.left && (!this.right || this.right.left !== null) || this.left && this.left.right !== this.right) {
        let left = this.left;
        let o;
        if (left !== null) {
          o = left.right;
        } else if (this.parentSub !== null) {
          o = this.parent._map.get(this.parentSub) || null;
          while (o !== null && o.left !== null) {
            o = o.left;
          }
        } else {
          o = this.parent._start;
        }
        const conflictingItems = new Set;
        const itemsBeforeOrigin = new Set;
        while (o !== null && o !== this.right) {
          itemsBeforeOrigin.add(o);
          conflictingItems.add(o);
          if (compareIDs(this.origin, o.origin)) {
            if (o.id.client < this.id.client) {
              left = o;
              conflictingItems.clear();
            } else if (compareIDs(this.rightOrigin, o.rightOrigin)) {
              break;
            }
          } else if (o.origin !== null && itemsBeforeOrigin.has(getItem(transaction.doc.store, o.origin))) {
            if (!conflictingItems.has(getItem(transaction.doc.store, o.origin))) {
              left = o;
              conflictingItems.clear();
            }
          } else {
            break;
          }
          o = o.right;
        }
        this.left = left;
      }
      if (this.left !== null) {
        const right = this.left.right;
        this.right = right;
        this.left.right = this;
      } else {
        let r;
        if (this.parentSub !== null) {
          r = this.parent._map.get(this.parentSub) || null;
          while (r !== null && r.left !== null) {
            r = r.left;
          }
        } else {
          r = this.parent._start;
          this.parent._start = this;
        }
        this.right = r;
      }
      if (this.right !== null) {
        this.right.left = this;
      } else if (this.parentSub !== null) {
        this.parent._map.set(this.parentSub, this);
        if (this.left !== null) {
          this.left.delete(transaction);
        }
      }
      if (this.parentSub === null && this.countable && !this.deleted) {
        this.parent._length += this.length;
      }
      addStruct(transaction.doc.store, this);
      this.content.integrate(transaction, this);
      addChangedTypeToTransaction(transaction, this.parent, this.parentSub);
      if (this.parent._item !== null && this.parent._item.deleted || this.parentSub !== null && this.right !== null) {
        this.delete(transaction);
      }
    } else {
      new GC(this.id, this.length).integrate(transaction, 0);
    }
  }
  get next() {
    let n = this.right;
    while (n !== null && n.deleted) {
      n = n.right;
    }
    return n;
  }
  get prev() {
    let n = this.left;
    while (n !== null && n.deleted) {
      n = n.left;
    }
    return n;
  }
  get lastId() {
    return this.length === 1 ? this.id : createID(this.id.client, this.id.clock + this.length - 1);
  }
  mergeWith(right) {
    if (this.constructor === right.constructor && compareIDs(right.origin, this.lastId) && this.right === right && compareIDs(this.rightOrigin, right.rightOrigin) && this.id.client === right.id.client && this.id.clock + this.length === right.id.clock && this.deleted === right.deleted && this.redone === null && right.redone === null && this.content.constructor === right.content.constructor && this.content.mergeWith(right.content)) {
      const searchMarker = this.parent._searchMarker;
      if (searchMarker) {
        searchMarker.forEach((marker) => {
          if (marker.p === right) {
            marker.p = this;
            if (!this.deleted && this.countable) {
              marker.index -= this.length;
            }
          }
        });
      }
      if (right.keep) {
        this.keep = true;
      }
      this.right = right.right;
      if (this.right !== null) {
        this.right.left = this;
      }
      this.length += right.length;
      return true;
    }
    return false;
  }
  delete(transaction) {
    if (!this.deleted) {
      const parent = this.parent;
      if (this.countable && this.parentSub === null) {
        parent._length -= this.length;
      }
      this.markDeleted();
      addToDeleteSet(transaction.deleteSet, this.id.client, this.id.clock, this.length);
      addChangedTypeToTransaction(transaction, parent, this.parentSub);
      this.content.delete(transaction);
    }
  }
  gc(store, parentGCd) {
    if (!this.deleted) {
      throw unexpectedCase();
    }
    this.content.gc(store);
    if (parentGCd) {
      replaceStruct(store, this, new GC(this.id, this.length));
    } else {
      this.content = new ContentDeleted(this.length);
    }
  }
  write(encoder, offset) {
    const origin = offset > 0 ? createID(this.id.client, this.id.clock + offset - 1) : this.origin;
    const rightOrigin = this.rightOrigin;
    const parentSub = this.parentSub;
    const info = this.content.getRef() & BITS5 | (origin === null ? 0 : BIT8) | (rightOrigin === null ? 0 : BIT7) | (parentSub === null ? 0 : BIT6);
    encoder.writeInfo(info);
    if (origin !== null) {
      encoder.writeLeftID(origin);
    }
    if (rightOrigin !== null) {
      encoder.writeRightID(rightOrigin);
    }
    if (origin === null && rightOrigin === null) {
      const parent = this.parent;
      if (parent._item !== undefined) {
        const parentItem = parent._item;
        if (parentItem === null) {
          const ykey = findRootTypeKey(parent);
          encoder.writeParentInfo(true);
          encoder.writeString(ykey);
        } else {
          encoder.writeParentInfo(false);
          encoder.writeLeftID(parentItem.id);
        }
      } else if (parent.constructor === String) {
        encoder.writeParentInfo(true);
        encoder.writeString(parent);
      } else if (parent.constructor === ID) {
        encoder.writeParentInfo(false);
        encoder.writeLeftID(parent);
      } else {
        unexpectedCase();
      }
      if (parentSub !== null) {
        encoder.writeString(parentSub);
      }
    }
    this.content.write(encoder, offset);
  }
}
var readItemContent = (decoder, info) => contentRefs[info & BITS5](decoder);
var contentRefs = [
  () => {
    unexpectedCase();
  },
  readContentDeleted,
  readContentJSON,
  readContentBinary,
  readContentString,
  readContentEmbed,
  readContentFormat,
  readContentType,
  readContentAny,
  readContentDoc,
  () => {
    unexpectedCase();
  }
];
var structSkipRefNumber = 10;

class Skip extends AbstractStruct {
  get deleted() {
    return true;
  }
  delete() {}
  mergeWith(right) {
    if (this.constructor !== right.constructor) {
      return false;
    }
    this.length += right.length;
    return true;
  }
  integrate(transaction, offset) {
    unexpectedCase();
  }
  write(encoder, offset) {
    encoder.writeInfo(structSkipRefNumber);
    writeVarUint(encoder.restEncoder, this.length - offset);
  }
  getMissing(transaction, store) {
    return null;
  }
}
var glo = typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {};
var importIdentifier = "__ $YJS$ __";
if (glo[importIdentifier] === true) {
  console.error("Yjs was already imported. This breaks constructor checks and will lead to issues! - https://github.com/yjs/yjs/issues/438");
}
glo[importIdentifier] = true;

// ../packages/notes/src/segments.ts
var isHigh = (c) => c >= 55296 && c <= 56319;
var isLow = (c) => c >= 56320 && c <= 57343;
var segmentKey = (fileId, n) => `${fileId}~${n}`;
var fileOfKey = (key) => key.split("~")[0];
var singleLayout = (fileId) => ({ layout: 0, keys: [fileId] });
function frontmatterEnd(text) {
  const block = frontmatterBlock(text);
  if (block)
    return block.length;
  return /^\uFEFF?---(?:\r\n|\r|\n)/.test(text) ? null : 0;
}
function safeCut(text, at) {
  let p = Math.max(1, Math.min(at, text.length - 1));
  const code = text.charCodeAt(p);
  if (code >= 56320 && code <= 57343)
    p--;
  if (text[p - 1] === "\r" && text[p] === `
`)
    p--;
  return p;
}
function layoutText(text, sizes, first = true) {
  const fm = first ? frontmatterEnd(text) : 0;
  if (fm === null ? text.length > sizes.hardCap : fm > sizes.hardCap)
    return null;
  if (text.length <= sizes.splitAt)
    return [text];
  const pieces = [];
  let start = 0;
  if (fm && fm > sizes.target / 2) {
    pieces.push(text.slice(0, fm));
    start = fm;
  }
  const fences = fenceRanges(text);
  const inFence = (p) => fences.some(([a, b]) => p > a && p < b);
  while (text.length - start > sizes.splitAt || start === 0 && fm && text.length - start > sizes.target && fm > sizes.target) {
    const ideal = start + sizes.target;
    const min = Math.max(start + 1, start === 0 && fm ? fm : start + 1, start + Math.floor(sizes.target / 2));
    const max = Math.min(text.length - 1, start + sizes.hardCap);
    let cut = -1;
    for (let p = text.indexOf(`
`, ideal - 1);p !== -1 && p + 1 <= max; p = text.indexOf(`
`, p + 1)) {
      if (!inFence(p + 1)) {
        cut = p + 1;
        break;
      }
    }
    if (cut === -1) {
      for (let p = text.lastIndexOf(`
`, ideal - 1);p !== -1 && p + 1 >= min; p = text.lastIndexOf(`
`, p - 1)) {
        if (!inFence(p + 1)) {
          cut = p + 1;
          break;
        }
      }
    }
    if (cut === -1) {
      const p = text.indexOf(`
`, ideal - 1);
      cut = p !== -1 && p + 1 <= max ? p + 1 : safeCut(text, ideal);
    }
    if (cut <= start)
      cut = safeCut(text, ideal);
    pieces.push(text.slice(start, cut));
    start = cut;
  }
  pieces.push(text.slice(start));
  return pieces;
}
function fenceRanges(text) {
  const out = [];
  const re = /^[ \t]{0,3}(`{3,}|~{3,})/gm;
  let open = null;
  for (let m = re.exec(text);m; m = re.exec(text)) {
    if (!open)
      open = { at: m.index, fence: m[1] };
    else if (m[1][0] === open.fence[0] && m[1].length >= open.fence.length) {
      out.push([open.at, m.index + m[0].length]);
      open = null;
    }
  }
  if (open)
    out.push([open.at, text.length]);
  return out;
}
var joinTexts = (texts) => texts.map((t) => t.toString()).join("");
function applyChange(texts, from, to, insert, origin) {
  let offset = 0;
  let inserted = !insert;
  for (let i = 0;i < texts.length; i++) {
    const t = texts[i];
    const len = t.length;
    const segStart = offset;
    const segEnd = offset + len;
    offset = segEnd;
    const delFrom = Math.max(from, segStart);
    const delTo = Math.min(to, segEnd);
    const insertHere = !inserted && from >= segStart && from <= segEnd;
    if (delTo <= delFrom && !insertHere)
      continue;
    t.doc.transact(() => {
      if (delTo > delFrom)
        t.delete(delFrom - segStart, delTo - delFrom);
      if (insertHere) {
        t.insert(from - segStart, insert);
        inserted = true;
      }
    }, origin);
  }
  if (!inserted && texts.length)
    texts[texts.length - 1].doc.transact(() => texts[texts.length - 1].insert(texts[texts.length - 1].length, insert), origin);
}
function changeBetween(from, to) {
  if (from === to)
    return null;
  let start = 0;
  const max = Math.min(from.length, to.length);
  while (start < max && from.charCodeAt(start) === to.charCodeAt(start))
    start++;
  if (start > 0 && isHigh(from.charCodeAt(start - 1)))
    start--;
  let end = 0;
  while (end < max - start && from.charCodeAt(from.length - 1 - end) === to.charCodeAt(to.length - 1 - end))
    end++;
  if (end > 0 && isLow(from.charCodeAt(from.length - end)))
    end--;
  return { at: start, remove: from.length - start - end, insert: to.slice(start, to.length - end) };
}
var MAX_LINE_EDITS = 1000;
function changesBetween(from, to, wholeLines = false) {
  const changes = lineChanges(from, to);
  if (!wholeLines)
    return changes;
  return changes.map((c) => wholeLines === true || wholeLines(c) ? toWholeLines(from, c) : c);
}
function toWholeLines(from, c) {
  const end = c.at + c.remove;
  const start = c.at === 0 ? 0 : from.lastIndexOf(`
`, c.at - 1) + 1;
  const endsLine = end === from.length || end > start && from[end - 1] === `
` || c.remove === 0 && c.insert.endsWith(`
`);
  if (start === c.at && endsLine)
    return c;
  const next = from.indexOf(`
`, end);
  const stop = end > c.at && from[end - 1] === `
` ? end : next === -1 ? from.length : next + 1;
  return { at: start, remove: stop - start, insert: from.slice(start, c.at) + c.insert + from.slice(end, stop) };
}
function lineChanges(from, to) {
  const whole = changeBetween(from, to);
  if (!whole)
    return [];
  const start = whole.at === 0 ? 0 : from.lastIndexOf(`
`, whole.at - 1) + 1;
  const removedEnd = whole.at + whole.remove;
  const atLineStart = removedEnd === 0 || removedEnd === from.length || from[removedEnd - 1] === `
`;
  const nextNewline = from.indexOf(`
`, removedEnd);
  const endFrom = atLineStart ? removedEnd : nextNewline === -1 ? from.length : nextNewline + 1;
  const endTo = to.length - (from.length - endFrom);
  const oldLines = splitLines(from.slice(start, endFrom));
  const newLines = splitLines(to.slice(start, endTo));
  const matched = matchLines(oldLines, newLines, MAX_LINE_EDITS);
  if (!matched)
    return [whole];
  const changes = [];
  let i = 0;
  let j = 0;
  let offset = start;
  while (i < oldLines.length || j < newLines.length) {
    if (i < oldLines.length && matched[i] === j) {
      offset += oldLines[i].length;
      i++;
      j++;
      continue;
    }
    let nextI = i;
    while (nextI < oldLines.length && matched[nextI] === -1)
      nextI++;
    const nextJ = nextI < oldLines.length ? matched[nextI] : newLines.length;
    const oldRun = oldLines.slice(i, nextI).join("");
    const c = changeBetween(oldRun, newLines.slice(j, nextJ).join(""));
    if (c)
      changes.push({ at: offset + c.at, remove: c.remove, insert: c.insert });
    offset += oldRun.length;
    i = nextI;
    j = nextJ;
  }
  return changes;
}
function setSegmentsText(texts, to, origin, wholeLines = false) {
  const changes = changesBetween(joinTexts(texts), to, wholeLines);
  if (!changes.length)
    return;
  const applyAll = () => {
    for (let k = changes.length - 1;k >= 0; k--) {
      const c = changes[k];
      applyChange(texts, c.at, c.at + c.remove, c.insert, origin);
    }
  };
  const docs = [...new Set(texts.map((t) => t.doc))];
  docs.reduceRight((inner, doc) => () => doc.transact(inner, origin), applyAll)();
}

// ../packages/notes/src/index.ts
var TEXT_KEY = "content";
var textOf = (doc) => doc.getText(TEXT_KEY);
function docFrom(update) {
  const doc = new Doc;
  if (update && update.length)
    applyUpdate(doc, update);
  return doc;
}
function splitUpdate(update, maxPart) {
  if (update.length <= maxPart)
    return [update];
  const parts = [];
  for (let i = 0;i < update.length; i += maxPart)
    parts.push(update.slice(i, i + maxPart));
  return parts;
}
function joinParts(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

// src/core/frontmatter-edit.ts
var OPENS = /^\uFEFF?---(?:\r\n|\r|\n)/;
var ITEM = /^([ \t]*-)(?:([ \t]+)(.*))?$/;
var WIKI = /^\[\[[^[\]]*\]\]$/;
var NUMBER2 = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/;
var OTHER_NUMBER = /^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$/;
var SPECIAL_WORD = /^(?:true|false|null|~)$/i;
function editProperties(text, edits) {
  const bom = text.startsWith("\uFEFF") ? 1 : 0;
  const lines = splitLines3(text, bom);
  const eol = lines[0]?.text.endsWith("\r") || /\r\n/.test(text.slice(0, 2000)) ? `\r
` : `
`;
  const plain = (l) => l.text.replace(/\r$/, "");
  const head = frontmatterBlock(text);
  if (!head && OPENS.test(text) || /\r(?!\n)/.test(head))
    return "unreadable";
  const opens = head !== "";
  const blockLines = head.slice(bom).split(`
`);
  const close = opens ? blockLines.length - (blockLines[blockLines.length - 1] === "" ? 2 : 1) : -1;
  const body = opens ? lines.slice(1, close).map(plain) : [];
  const entries = readEntries(body);
  const prefix = itemPrefix(body, entries);
  const found = (name) => entries.find((e) => !e.removed && e.key.toLowerCase() === name.toLowerCase());
  const added = [];
  const find = (name) => found(name) ?? added.find((e) => !e.removed && e.key.toLowerCase() === name.toLowerCase());
  for (const name of edits.remove ?? []) {
    const e = find(name);
    if (e)
      e.removed = true;
  }
  for (const [name, value] of Object.entries(edits.set ?? {})) {
    const e = find(name);
    if (e)
      e.next = render(e.keyText, value, styleOf(e, body, prefix), comment(e));
    else
      added.push(fresh(name, render(yamlKey(name), value, { flow: false, prefix }, "")));
  }
  for (const [name, items] of Object.entries(edits.drop ?? {})) {
    const e = find(name);
    if (e)
      dropItems(e, body, items, prefix);
  }
  for (const [name, items] of Object.entries(edits.add ?? {})) {
    const wanted = [...new Set(items.map((x) => x.trim()).filter(Boolean))];
    if (!wanted.length)
      continue;
    const emptied = entries.find((x) => x.emptied && x.key.toLowerCase() === name.toLowerCase());
    const e = find(name);
    if (!e && emptied) {
      emptied.removed = false;
      emptied.next = render(emptied.keyText, wanted, styleOf(emptied, body, prefix), comment(emptied));
    } else if (e)
      addItems(e, body, wanted, prefix);
    else
      added.push(fresh(name, render(yamlKey(name), wanted, { flow: false, prefix }, "")));
  }
  const at = (i) => lines[i + 1];
  const out = [];
  for (const e of entries) {
    if (!e.removed && e.next === null)
      continue;
    const from = at(e.first).start;
    const to = at(e.last).end;
    const old = text.slice(from, to);
    const lineBreak = at(e.last).end > at(e.last).start + at(e.last).text.length;
    const now = e.removed ? "" : e.next.join(eol) + (lineBreak ? eol : "");
    const c = changeBetween(old, now);
    if (c)
      out.push({ at: from + c.at, remove: c.remove, insert: c.insert });
  }
  const newLines = added.filter((e) => !e.removed).flatMap((e) => e.next);
  if (newLines.length) {
    const insert = newLines.join(eol) + eol;
    if (opens)
      out.push({ at: lines[close].start, remove: 0, insert });
    else
      out.push({ at: bom, remove: 0, insert: `---${eol}${insert}---${eol}` });
  }
  out.sort((a, b) => b.at - a.at);
  return editsHold(text, out, edits) ? out : "unreadable";
}
function editsHold(text, changes, edits) {
  const before = readFacts("note.md", text);
  let after = text;
  for (const c of changes)
    after = after.slice(0, c.at) + c.insert + after.slice(c.at + c.remove);
  const read = readFacts("note.md", after);
  if (!before.ok || !read.ok)
    return false;
  const was = before.value.properties;
  const now = read.value.properties;
  const named = new Set([...Object.keys(edits.set ?? {}), ...edits.remove ?? [], ...Object.keys(edits.add ?? {}), ...Object.keys(edits.drop ?? {})].map((n) => n.toLowerCase()));
  for (const key of new Set([...Object.keys(was), ...Object.keys(now)])) {
    if (named.has(key.toLowerCase()))
      continue;
    if (Object.hasOwn(was, key) !== Object.hasOwn(now, key) || JSON.stringify(was[key]) !== JSON.stringify(now[key]))
      return false;
  }
  const valueOf = (name) => now[Object.keys(now).find((k) => k.toLowerCase() === name.toLowerCase()) ?? ""];
  const itemsOf = (name) => {
    const v = valueOf(name);
    return v === undefined || v === null ? [] : (Array.isArray(v) ? v : [v]).map(itemText);
  };
  const listed = (record, name) => Object.keys(record ?? {}).some((n) => n.toLowerCase() === name.toLowerCase());
  for (const name of edits.remove ?? []) {
    if (listed(edits.set, name) || listed(edits.add, name))
      continue;
    if (Object.keys(now).some((k) => k.toLowerCase() === name.toLowerCase()))
      return false;
  }
  for (const [name, value] of Object.entries(edits.set ?? {})) {
    if (listed(edits.add, name) || listed(edits.drop, name))
      continue;
    if (JSON.stringify(valueOf(name) ?? null) !== JSON.stringify(value))
      return false;
  }
  for (const [name, items] of Object.entries(edits.add ?? {})) {
    const held = itemsOf(name);
    if (items.some((x) => x.trim() && !held.includes(x.trim())))
      return false;
  }
  for (const [name, items] of Object.entries(edits.drop ?? {})) {
    const held = itemsOf(name);
    const again = Object.entries(edits.add ?? {}).filter(([n]) => n.toLowerCase() === name.toLowerCase()).flatMap(([, xs]) => xs.map((x) => x.trim()));
    if (items.some((x) => !again.includes(x.trim()) && held.includes(x.trim())))
      return false;
  }
  return true;
}
function splitLines3(text, from) {
  const out = [];
  let start = from;
  while (start < text.length) {
    const nl = text.indexOf(`
`, start);
    const end = nl < 0 ? text.length : nl + 1;
    out.push({ text: text.slice(start, nl < 0 ? text.length : nl), start, end });
    start = end;
  }
  return out;
}
function readEntries(body) {
  const out = [];
  let current = null;
  let blockIndent = -1;
  body.forEach((line, i) => {
    if (current?.kind === "block-text") {
      const indent = line.length - line.trimStart().length;
      if (line.trim() === "")
        return;
      if (blockIndent < 0 && indent > 0)
        blockIndent = indent;
      if (indent > 0 && indent >= blockIndent) {
        current.last = i;
        return;
      }
    }
    const t = line.trim();
    if (t === "" || t.startsWith("#"))
      return;
    if (ITEM.test(line)) {
      if (!current)
        return;
      if (current.kind === "empty")
        current.kind = "block-list";
      if (current.kind === "block-list") {
        current.items.push(i);
        current.last = i;
      }
      return;
    }
    if (/^\s/.test(line))
      return;
    const key = keyOf(line);
    if (!key) {
      current = null;
      return;
    }
    const value = key.raw.trim();
    const kind = value === "" || value.startsWith("#") ? "empty" : /^[|>][+-]?[1-9]?[+-]?(?:[ \t]+#.*)?$/.test(value) ? "block-text" : value.startsWith("[") && !WIKI.test(value.replace(/[ \t]+#.*$/, "")) ? "flow" : "scalar";
    current = { key: key.key, keyText: key.keyText, kind, raw: key.raw, first: i, last: i, items: [], next: null, removed: false };
    blockIndent = -1;
    out.push(current);
  });
  return out;
}
function keyOf(line) {
  if (line[0] === '"' || line[0] === "'") {
    const q = quotedEnd(line, 0);
    if (q < 0)
      return null;
    const m = /^[ \t]*:(?:[ \t]+(.*))?$/.exec(line.slice(q));
    if (!m)
      return null;
    const key = scalarValue(line.slice(0, q));
    return { key: typeof key === "string" ? key : line.slice(1, q - 1), keyText: line.slice(0, q), raw: m[1] ?? "" };
  }
  const m = /^(.*?)[ \t]*:(?:[ \t]+(.*))?$/.exec(line);
  if (!m || m[1] === "" || /^[[\]{},&*!|>%@`]/.test(m[1]))
    return null;
  return { key: m[1], keyText: m[1], raw: m[2] ?? "" };
}
function quotedEnd(s, i) {
  const q = s[i];
  for (let j = i + 1;j < s.length; j++) {
    if (q === "'" && s[j] === "'") {
      if (s[j + 1] === "'")
        j++;
      else
        return j + 1;
    } else if (q === '"' && s[j] === "\\")
      j++;
    else if (q === '"' && s[j] === '"')
      return j + 1;
  }
  return -1;
}
function scalarValue(raw) {
  const r = readFacts("x.md", `---
k: ${raw}
---
`);
  if (!r.ok || !("k" in r.value.properties))
    return raw.trim();
  return r.value.properties.k;
}
var itemText = (value) => value === null || value === undefined ? "" : String(value).trim();
function flowItems(raw) {
  const start = raw.indexOf("[");
  if (start < 0)
    return null;
  const items = [];
  let depth = 0;
  let piece = "";
  for (let j = start;j < raw.length; j++) {
    const c = raw[j];
    if (c === '"' || c === "'") {
      const end = quotedEnd(raw, j);
      if (end < 0)
        return null;
      piece += raw.slice(j, end);
      j = end - 1;
      continue;
    }
    if (c === "[") {
      depth++;
      if (depth === 1)
        continue;
    } else if (c === "]") {
      depth--;
      if (depth === 0) {
        if (piece.trim() || items.length)
          items.push(piece.trim());
        const rest = raw.slice(j + 1);
        if (!/^[ \t]*(?:#.*)?$/.test(rest))
          return null;
        return { items: items.filter((x, i) => x !== "" || i < items.length - 1), comment: rest.trim() };
      }
    } else if (c === "," && depth === 1) {
      items.push(piece.trim());
      piece = "";
      continue;
    }
    piece += c;
  }
  return null;
}
function comment(e) {
  if (e.kind === "flow")
    return flowItems(e.raw)?.comment ?? "";
  const raw = e.raw.trim();
  if (raw.startsWith("#"))
    return raw;
  if (raw[0] === '"' || raw[0] === "'") {
    const end = quotedEnd(raw, 0);
    return end < 0 ? "" : raw.slice(end).trim();
  }
  return /[ \t](#.*)$/.exec(raw)?.[1] ?? "";
}
function styleOf(e, body, prefix) {
  if (e.kind === "flow")
    return { flow: true, prefix };
  if (e.kind === "block-list")
    return { flow: false, prefix: ITEM.exec(body[e.items[0]])[1] + " " };
  return { flow: false, prefix };
}
function itemPrefix(body, entries) {
  const list = entries.find((e) => e.kind === "block-list");
  if (!list)
    return "  - ";
  const m = ITEM.exec(body[list.items[0]]);
  return m[1] + (m[2] ?? " ");
}
function fresh(name, next) {
  return { key: name, keyText: yamlKey(name), kind: "empty", raw: "", first: -1, last: -1, items: [], next, removed: false };
}
function render(keyText, value, style, note) {
  const tail = note ? ` ${note}` : "";
  if (!Array.isArray(value)) {
    const v = value === null ? "" : typeof value === "string" ? yamlString(value) : String(value);
    return [`${keyText}:${v === "" ? "" : " " + v}${tail}`];
  }
  if (!value.length)
    return [`${keyText}: []${tail}`];
  if (style.flow)
    return [`${keyText}: [${value.map((x) => yamlString(x, true)).join(", ")}]${tail}`];
  return [`${keyText}:${tail}`, ...value.map((x) => style.prefix + yamlString(x))];
}
function linesOf(e, body) {
  return e.next ?? body.slice(e.first, e.last + 1);
}
function listValues(e, body) {
  const lines = linesOf(e, body);
  const raw = keyOf(lines[0])?.raw ?? "";
  const value = raw.trim();
  if (value === "" || value.startsWith("#")) {
    const raws = lines.slice(1).map((l) => ITEM.exec(l)?.[3]).filter((x) => x !== undefined);
    return { raws, values: raws.map((r) => itemText(scalarValue(r))) };
  }
  if (value.startsWith("[") && !WIKI.test(value.replace(/[ \t]+#.*$/, ""))) {
    const raws = flowItems(raw)?.items ?? [];
    return { raws, values: raws.map((r) => itemText(scalarValue(r))) };
  }
  if (/^[|>]/.test(value)) {
    const text = lines.slice(1).map((l) => l.trim()).join(" ");
    return { raws: [yamlString(text)], values: [text] };
  }
  return { raws: [value.replace(/[ \t]+#.*$/, "")], values: [itemText(scalarValue(value))] };
}
function dropItems(e, body, items, prefix) {
  const gone = new Set(items.map((x) => x.trim()));
  if (e.next === null && e.kind === "block-list") {
    const keep = e.items.filter((i) => !gone.has(itemText(scalarValue(ITEM.exec(body[i])[3] ?? ""))));
    if (keep.length === e.items.length)
      return;
    if (!keep.length) {
      e.removed = e.emptied = true;
      return;
    }
    const dropped = new Set(e.items.filter((i) => !keep.includes(i)));
    e.next = body.slice(e.first, e.last + 1).filter((_, k) => !dropped.has(e.first + k));
    while (e.next.length && e.next[e.next.length - 1].trim() === "")
      e.next.pop();
    return;
  }
  const { raws, values } = listValues(e, body);
  const kept = raws.filter((_, i) => !gone.has(values[i]));
  if (kept.length === raws.length)
    return;
  if (!kept.length) {
    e.removed = e.emptied = true;
    return;
  }
  const lines = linesOf(e, body);
  const key = keyOf(lines[0]);
  if (e.next === null && e.kind === "flow") {
    const note = flowItems(key.raw)?.comment;
    e.next = [`${key.keyText}: [${kept.join(", ")}]${note ? " " + note : ""}`];
  } else
    e.next = [`${key.keyText}:`, ...kept.map((r) => prefix + r)];
}
function addItems(e, body, items, prefix) {
  const { raws, values } = listValues(e, body);
  const missing = items.filter((x) => !values.includes(x));
  if (!missing.length)
    return;
  const lines = linesOf(e, body);
  const key = keyOf(lines[0]);
  const value = key.raw.trim();
  if (value.startsWith("[") && !WIKI.test(value.replace(/[ \t]+#.*$/, "")) && lines.length === 1) {
    const parsed = flowItems(key.raw);
    const note = parsed?.comment;
    e.next = [`${key.keyText}: [${[...raws, ...missing.map((x) => yamlString(x, true))].join(", ")}]${note ? " " + note : ""}`];
    return;
  }
  if (value === "" || value.startsWith("#")) {
    const itemLine = lines.slice(1).find((l) => ITEM.test(l));
    const own = itemLine ? ITEM.exec(itemLine)[1] + " " : prefix;
    e.next = [...lines, ...missing.map((x) => own + yamlString(x))];
    return;
  }
  e.next = [`${key.keyText}:`, ...[...raws, ...missing.map((x) => yamlString(x))].map((r) => prefix + r)];
}
var yamlKey = (k) => /^[A-Za-z0-9][A-Za-z0-9 _-]*$/.test(k) && k === k.trim() ? k : quote(k);
function yamlString(s, inFlow = false) {
  const risky = s === "" || s !== s.trim() || /[\u0000-\u001f\u007f]/.test(s) || /^[-?:,[\]{}#&*!|>'"%@`]/.test(s) || /:[ \t]|:$|[ \t]#/.test(s) || SPECIAL_WORD.test(s) || NUMBER2.test(s) || OTHER_NUMBER.test(s) || inFlow && /[,[\]{}]/.test(s);
  return risky ? quote(s) : s;
}
function quote(s) {
  let out = '"';
  for (const c of s) {
    if (c === '"')
      out += "\\\"";
    else if (c === "\\")
      out += "\\\\";
    else if (c === `
`)
      out += "\\n";
    else if (c === "\t")
      out += "\\t";
    else if (c === "\r")
      out += "\\r";
    else if (c < " " || c === "")
      out += "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0");
    else
      out += c;
  }
  return out + '"';
}
function propertyLines(name, value) {
  return render(yamlKey(name), value, { flow: false, prefix: "  - " }, "");
}

// ../packages/drawing/src/model.ts
var drawingVersion = 1;
var boxTypes = ["rectangle", "ellipse", "diamond", "frame", "text", "image", "icon", "chart", "plot", "embed", "pdf", "quote", "piece"];
var pathTypes = ["line", "arrow"];
var elementTypes = [...boxTypes, ...pathTypes, "stroke", "comment"];
var emptyDrawing = () => ({ version: drawingVersion, elements: [] });
var isStroke = (el) => el.type === "stroke";
function isElement(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return false;
  const el = value;
  if (typeof el.id !== "string" || !el.id || !elementTypes.includes(el.type))
    return false;
  for (const key of ["x", "y", "w", "h"])
    if (typeof el[key] !== "number" || !Number.isFinite(el[key]))
      return false;
  if (el.type === "plot" && typeof el.plot !== "string")
    return false;
  if (el.type === "embed" && typeof el.src !== "string")
    return false;
  if (el.type === "chart" && (typeof el.chart !== "object" || el.chart === null || Array.isArray(el.chart)))
    return false;
  if ((el.type === "pdf" || el.type === "quote") && typeof el.link !== "string")
    return false;
  if (el.type === "quote" && typeof el.text !== "string")
    return false;
  if (el.type === "comment" && !isCommentShape(el))
    return false;
  if (el.type === "piece" && !isPieceShape(el))
    return false;
  if (el.type === "line" || el.type === "arrow" || el.type === "stroke") {
    if (!Array.isArray(el.points) || el.points.some((p) => !Array.isArray(p) || p.some((n) => typeof n !== "number")))
      return false;
  }
  return true;
}
var isRect = (value) => Array.isArray(value) && value.length === 4 && value.every((n) => typeof n === "number" && Number.isFinite(n));
function isPieceShape(el) {
  const from = el.from;
  if (typeof from !== "object" || from === null || !isRect(from.rect))
    return false;
  if (!Number.isInteger(from.page) || from.page < 1 || !Number.isInteger(from.map) || from.map < 0)
    return false;
  const [left, bottom, right, top] = from.rect;
  if (right <= left || top <= bottom || !(el.w > 0) || !(el.h > 0))
    return false;
  if (typeof el.paper !== "string" || !/^#[0-9a-f]{6}$/i.test(el.paper))
    return false;
  return el.gaps === undefined || Array.isArray(el.gaps) && el.gaps.every(isRect);
}
function isCommentShape(el) {
  if (el.w !== 0 || el.h !== 0)
    return false;
  if (typeof el.thread !== "string" || !el.thread)
    return false;
  if (el.on === undefined)
    return true;
  const on = el.on;
  return typeof on === "object" && on !== null && !Array.isArray(on) && typeof on.id === "string";
}

// ../packages/drawing/src/format.ts
var drawingLanguage = "oxidian-drawing";
var drawingProperty = "oxidian-drawing";
var textSectionPattern = /<!-- oxidian-drawing-text -->[\s\S]*?<!-- \/oxidian-drawing-text -->/g;
function findDrawingBlocks(text) {
  const blocks = [];
  let offset = 0;
  let index = 0;
  let inFrontmatter = false;
  let fence = null;
  for (const line of text.split(`
`)) {
    const lineStart = offset;
    offset += line.length + 1;
    const content = line.replace(/\r$/, "");
    if (index++ === 0 && content === "---") {
      inFrontmatter = true;
      continue;
    }
    if (inFrontmatter) {
      if (content === "---" || content === "...")
        inFrontmatter = false;
      continue;
    }
    if (fence) {
      const close = new RegExp(`^\\s{0,3}${fence.marker[0] === "`" ? "`" : "~"}{${fence.marker.length},}\\s*$`);
      if (!close.test(content))
        continue;
      if (fence.language === drawingLanguage) {
        blocks.push({
          from: fence.from,
          to: lineStart + content.length,
          source: text.slice(fence.contentFrom, Math.max(fence.contentFrom, lineStart - 1)),
          contentFrom: fence.contentFrom,
          closed: true
        });
      }
      fence = null;
      continue;
    }
    const open = /^\s{0,3}(`{3,}|~{3,})\s*([^\s`]*)/.exec(content);
    if (open)
      fence = { marker: open[1], language: open[2].toLowerCase(), from: lineStart, contentFrom: Math.min(offset, text.length) };
  }
  if (fence?.language === drawingLanguage) {
    blocks.push({ from: fence.from, to: text.length, source: text.slice(fence.contentFrom), contentFrom: fence.contentFrom, closed: false });
  }
  return blocks;
}
function parseDrawing(source) {
  const drawing = emptyDrawing();
  const broken = [];
  let sawHeader = false;
  for (const raw of source.split(`
`)) {
    const line = raw.trim();
    if (!line)
      continue;
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      broken.push(raw.replace(/\r$/, ""));
      continue;
    }
    if (isElement(value)) {
      drawing.elements.push(value);
    } else if (!sawHeader && typeof value === "object" && value !== null && !Array.isArray(value) && "version" in value) {
      sawHeader = true;
      const { elements: _ignored, ...header } = value;
      Object.assign(drawing, header);
      if (Array.isArray(_ignored)) {
        for (const el of _ignored)
          if (isElement(el))
            drawing.elements.push(el);
      }
    } else {
      broken.push(raw.replace(/\r$/, ""));
    }
  }
  if (broken.length)
    drawing.broken = broken;
  const seen = new Set;
  drawing.elements = drawing.elements.filter((el) => seen.has(el.id) ? false : (seen.add(el.id), true));
  return drawing;
}
var round = (n) => Math.round(n * 100) / 100;
function tidy(el) {
  const out = { ...el };
  for (const key of ["x", "y", "w", "h", "angle"])
    if (typeof out[key] === "number")
      out[key] = round(out[key]);
  if (Array.isArray(out.points))
    out.points = out.points.map((p) => p.map(round));
  if (out.angle === 0)
    delete out.angle;
  return out;
}
function serializeDrawing(drawing) {
  const { elements, broken, ...header } = drawing;
  const lines = [JSON.stringify({ ...header, version: header.version ?? drawingVersion })];
  for (const el of elements)
    lines.push(JSON.stringify(tidy(el)));
  if (broken)
    lines.push(...broken);
  return lines.join(`
`);
}
var drawingBlock = (drawing) => `\`\`\`${drawingLanguage}
${serializeDrawing(drawing)}
\`\`\``;
function frontmatterEnd2(text) {
  return frontmatterBlock(text).length;
}

// ../packages/drawing/src/ink-day.ts
var inkDayWidth = 100;
var inkNoteLimit = 256 * 1024;
var fallbackDay = [inkDayWidth, inkDayWidth];
function isDayShape(value) {
  return Array.isArray(value) && value.length === 2 && value.every((n) => typeof n === "number" && Number.isFinite(n) && n > 0);
}
function parseInkDay(noteText) {
  const block = findDrawingBlocks(noteText)[0];
  const drawing = block ? parseDrawing(block.source) : emptyDrawing();
  const day = isDayShape(drawing.day) ? [drawing.day[0], drawing.day[1]] : [fallbackDay[0], fallbackDay[1]];
  return { day, strokes: drawing.elements.filter(isStroke), drawing };
}
function drawingOf(ink) {
  const others = ink.drawing.elements.filter((el) => !isStroke(el));
  return { ...ink.drawing, version: ink.drawing.version ?? drawingVersion, day: [ink.day[0], ink.day[1]], elements: [...others, ...ink.strokes] };
}
function newInkNote(date, ink) {
  return `---
Start: ${date}
Ink: true
oxidian-drawing: true
---
${drawingBlock(drawingOf(ink))}
`;
}
function writeInkDay(noteText, ink) {
  const block = findDrawingBlocks(noteText)[0];
  const text = drawingBlock(drawingOf(ink));
  if (block)
    return noteText.slice(0, block.from) + text + (block.closed ? noteText.slice(block.to) : `
`);
  const end = frontmatterEnd2(noteText);
  const rest = noteText.slice(end);
  return noteText.slice(0, end) + text + `
` + (rest === "" || rest.startsWith(`
`) ? "" : `
`) + rest;
}
function addStrokes(ink, strokes) {
  const incoming = new Map(strokes.map((s) => [s.id, s]));
  const kept = ink.strokes.map((s) => incoming.get(s.id) ?? s);
  const known = new Set(ink.strokes.map((s) => s.id));
  const added = strokes.filter((s) => !known.has(s.id));
  return { ...ink, strokes: [...kept, ...added] };
}
function removeStrokes(ink, ids) {
  const gone = new Set(ids);
  return { ...ink, strokes: ink.strokes.filter((s) => !gone.has(s.id)) };
}
var INK_NOTE_KEYS = new Set(["start", "ink", drawingProperty.toLowerCase()]);
function onlyInkProperties(noteText) {
  const end = frontmatterEnd2(noteText);
  if (!end)
    return true;
  const lines = noteText.slice(0, end).split(/\r?\n/).slice(1);
  while (lines.length && /^(?:---|\.\.\.)?[ \t]*$/.test(lines[lines.length - 1]))
    lines.pop();
  return lines.every((line) => {
    if (!line.trim() || /^\s/.test(line) || line.startsWith("#"))
      return true;
    const key = /^(["']?)([^"':#]+)\1\s*:(?:\s|$)/.exec(line)?.[2];
    return key !== undefined && INK_NOTE_KEYS.has(key.trim().toLowerCase());
  });
}
function isInkNoteDisposable(noteText, ink) {
  if (ink.strokes.length || ink.drawing.elements.some((el) => !isStroke(el)) || ink.drawing.broken?.length)
    return false;
  if (!onlyInkProperties(noteText))
    return false;
  const block = findDrawingBlocks(noteText)[0];
  let rest = noteText.slice(frontmatterEnd2(noteText));
  if (block)
    rest = noteText.slice(frontmatterEnd2(noteText), block.from) + noteText.slice(block.to);
  rest = rest.replace(new RegExp(textSectionPattern.source, "g"), (section) => section.replace(/<!--[\s\S]*?-->/g, "").trim() ? section : "");
  return rest.trim() === "";
}
function inkNoteBytes(text) {
  return new TextEncoder().encode(text).length;
}
var fitsInkLimit = (text) => inkNoteBytes(text) <= inkNoteLimit;
function inkNotePath(folder, date) {
  const clean = folder.replace(/^\/+|\/+$/g, "");
  return clean ? `${clean}/${date}.md` : `${date}.md`;
}

// src/core/widgets.ts
var TASK = /^([ \t]*(?:[-*+]|\d+[.)])[ \t]+\[)([ xX])(\][ \t]?)(.*)$/;
function tasks(text) {
  const out = [];
  let at = 0;
  let fence = null;
  for (const line of text.split(`
`)) {
    const f = /^[ \t]*(`{3,}|~{3,})/.exec(line);
    if (f)
      fence = fence === null ? f[1][0] : line.trimStart().startsWith(fence) ? null : fence;
    else if (fence === null) {
      const m = TASK.exec(line.replace(/\r$/, ""));
      if (m)
        out.push({ mark: at + m[1].length, done: m[2] !== " ", text: m[4] });
    }
    at += line.length + 1;
  }
  return out;
}
function toggleTask(text, n, done, expect) {
  const task = tasks(text)[n];
  if (!task)
    return "not-found";
  if (expect !== undefined && task.text.trim() !== expect.trim())
    return "conflict";
  if (task.done === done)
    return null;
  return { at: task.mark, remove: 1, insert: done ? "x" : " " };
}
function addTask(text, task) {
  const line = `- [ ] ${task.replace(/[\r\n]+/g, " ").trim()}`;
  const all = tasks(text);
  if (all.length) {
    const last = all[all.length - 1];
    const end = text.indexOf(`
`, last.mark);
    return end === -1 ? { at: text.length, remove: 0, insert: `
${line}` } : { at: end, remove: 0, insert: `
${line}` };
  }
  if (!text)
    return { at: 0, remove: 0, insert: `${line}
` };
  return { at: text.length, remove: 0, insert: `${text.endsWith(`
`) ? "" : `
`}${line}
` };
}
function noteText(properties, body = "") {
  const keys = Object.keys(properties);
  const yaml = keys.flatMap((k) => propertyLines(k, properties[k])).join(`
`);
  return (keys.length ? `---
${yaml}
---
` : "") + body;
}
function widgetInkPath(folder, day) {
  const clean = folder.trim().replace(/^\/+|\/+$/g, "");
  if (clean && clean.split("/").some((p) => !p.trim() || p.trim().startsWith(".")))
    return null;
  return inkNotePath(clean, day);
}
function widgetNotePath(folder, name) {
  const clean = (s) => s.replace(/[\\:*?"<>|#^[\]\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().replace(/[. ]+$/, "");
  const reserved = (s) => /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(s);
  if ([...folder.split("/"), name].some((p) => p.trim().startsWith(".")))
    return null;
  const parts = folder.split("/").map(clean).filter(Boolean);
  const file = clean(name.replace(/\//g, " "));
  if (!file || [...parts, file].some((p) => p === ".." || p.startsWith(".") || reserved(p)))
    return null;
  return [...parts, `${file}.md`].join("/");
}

// src/core/access.ts
function levelFor(reader, file, configDir, stored) {
  if (file.scope === "person")
    return file.owner === reader.person ? "edit" : "hidden";
  if (file.owner === reader.person)
    return "edit";
  const level = stored ?? "hidden";
  if (level === "edit" && adminOnly(classifyPath(file.path, { configDir })) && !reader.admin)
    return "read";
  return level;
}
function mayWritePath(reader, path, configDir) {
  return reader.admin || !adminOnly(classifyPath(path, { configDir }));
}

// src/core/files.ts
class Files {
  sql;
  configDir;
  now;
  sharing;
  constructor(sql, configDir, now) {
    this.sql = sql;
    this.configDir = configDir;
    this.now = now;
  }
  head() {
    return this.sql.all("SELECT MAX(seq) AS seq FROM log")[0]?.seq ?? 0;
  }
  missing(hashes) {
    const present = new Set;
    const now = this.now();
    for (let i = 0;i < hashes.length; i += 90) {
      const batch = hashes.slice(i, i + 90);
      const marks = batch.map(() => "?").join(",");
      for (const r of this.sql.all(`SELECT hash FROM chunks WHERE hash IN (${marks}) AND hash NOT IN (SELECT hash FROM gc_pending)`, ...batch))
        present.add(r.hash);
      this.sql.run(`UPDATE chunks SET offered = ? WHERE hash IN (${marks})`, now, ...batch);
    }
    return [...new Set(hashes)].filter((h) => !present.has(h));
  }
  chunkPresent(hash, size) {
    const now = this.now();
    this.sql.run("INSERT OR IGNORE INTO chunks (hash, size, created) VALUES (?, ?, ?)", hash, size, now);
    this.sql.run("UPDATE chunks SET offered = ?, unused_since = NULL WHERE hash = ?", now, hash);
  }
  recordVersion(fileId, version, op, person) {
    const now = this.now();
    this.sql.run("UPDATE blob_versions SET replaced = ? WHERE file_id = ? AND replaced IS NULL", now, fileId);
    this.sql.run("INSERT OR REPLACE INTO blob_versions (file_id, version, hash, size, mtime, created, replaced, by_person) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)", fileId, version, op.hash, op.size, op.mtime, now, person);
  }
  versions(reader, fileId) {
    const row = getFile(this.sql, fileId);
    if (!row || this.sharing.level(reader, row) === "hidden")
      throw new SyncError("not-found");
    if (row.owner !== reader.person)
      throw new SyncError("forbidden");
    const current = row.content_version ?? row.version;
    const versions = this.sql.all("SELECT version, hash, size, mtime, created, replaced FROM blob_versions WHERE file_id = ? AND hash != ? ORDER BY version DESC", fileId, "").map((v) => ({ ...v, current: v.version === current && !row.deleted, chunks: chunksOf(this.sql, fileId, v.version) })).filter((v) => v.current || !row.history_from || v.created >= row.history_from);
    return { path: row.deleted ? row.path : this.shownPath(reader, row), deleted: !!row.deleted, versions };
  }
  deletedFiles(reader) {
    const notes = this.sql.all(`SELECT f.file_id, f.path, nv.size, nv.created AS at FROM files f
				 JOIN note_versions nv ON nv.file_id = f.file_id AND nv.n = (SELECT MAX(n) FROM note_versions WHERE file_id = f.file_id)
				 WHERE f.owner = ? AND f.deleted = 1 AND f.kind = 'note'
				 ORDER BY nv.created DESC LIMIT 200`, reader.person).map((r) => ({ fileId: r.file_id, path: r.path, size: r.size, deleted: r.at, kind: "note" }));
    return [...notes, ...this.blobsDeleted(reader)].sort((a, b) => b.deleted - a.deleted).slice(0, 200);
  }
  blobsDeleted(reader) {
    return this.sql.all(`SELECT f.file_id, f.path, bv.size, bv.replaced AS at FROM files f
				 JOIN blob_versions bv ON bv.file_id = f.file_id AND bv.version = COALESCE(f.content_version, f.version)
				 WHERE f.owner = ? AND f.deleted = 1 AND f.kind = 'blob' AND bv.hash != ''
				   AND NOT EXISTS (SELECT 1 FROM files g WHERE g.deleted = 0 AND g.path_key = f.path_key AND g.file_id != f.file_id AND 0)
				 ORDER BY bv.replaced DESC LIMIT 200`, reader.person).map((r) => ({ fileId: r.file_id, path: r.path, size: r.size, deleted: r.at, kind: "blob" }));
  }
  collect(keepMs, graceMs, max = 1000) {
    const now = this.now();
    return this.sql.tx(() => {
      for (const v of this.sql.all("SELECT file_id, version FROM blob_versions WHERE replaced IS NOT NULL AND replaced < ?", now - keepMs)) {
        this.sql.run("DELETE FROM file_chunks WHERE file_id = ? AND version = ?", v.file_id, v.version);
        this.sql.run("DELETE FROM blob_versions WHERE file_id = ? AND version = ?", v.file_id, v.version);
      }
      this.sql.run("UPDATE chunks SET unused_since = ? WHERE unused_since IS NULL AND NOT EXISTS (SELECT 1 FROM file_chunks fc WHERE fc.hash = chunks.hash)", now);
      this.sql.run("UPDATE chunks SET unused_since = NULL WHERE unused_since IS NOT NULL AND EXISTS (SELECT 1 FROM file_chunks fc WHERE fc.hash = chunks.hash)");
      const due = this.sql.all(`SELECT hash FROM chunks WHERE unused_since IS NOT NULL AND unused_since < ? AND COALESCE(offered, created) < ?
					 AND hash NOT IN (SELECT hash FROM gc_pending) LIMIT ?`, now - graceMs, now - graceMs, max).map((r) => r.hash);
      for (const h of due)
        this.sql.run("INSERT OR IGNORE INTO gc_pending (hash) VALUES (?)", h);
      return this.sql.all("SELECT hash FROM gc_pending LIMIT ?", max).map((r) => r.hash);
    });
  }
  chunksDeleted(hashes) {
    this.sql.tx(() => {
      for (const h of hashes) {
        this.sql.run("DELETE FROM chunks WHERE hash = ?", h);
        this.sql.run("DELETE FROM gc_pending WHERE hash = ?", h);
      }
    });
  }
  canReadChunk(reader, hash) {
    const rows = this.sql.all(`SELECT f.* FROM file_chunks fc JOIN files f ON f.file_id = fc.file_id AND fc.version = COALESCE(f.content_version, f.version)
			 WHERE fc.hash = ? AND f.deleted = 0 LIMIT 50`, hash);
    if (rows.some((row) => this.sharing.level(reader, row) !== "hidden"))
      return true;
    return this.sql.all(`SELECT COUNT(*) AS n FROM file_chunks fc JOIN blob_versions bv ON bv.file_id = fc.file_id AND bv.version = fc.version
				 JOIN files f ON f.file_id = fc.file_id WHERE fc.hash = ? AND f.owner = ?`, hash, reader.person)[0].n > 0;
  }
  basesToRead(max, skip = new Set) {
    return this.sql.all("SELECT * FROM files WHERE deleted = 0 AND kind = 'blob' AND path LIKE '%.base' AND (base_hash IS NULL OR base_hash != hash) ORDER BY rowid LIMIT ?", max + skip.size).filter((row) => isBasePath(row.path) && !skip.has(`${row.file_id}:${row.hash}`)).slice(0, max).map((row) => ({ fileId: row.file_id, hash: row.hash, size: row.size, chunks: chunksOf(this.sql, row.file_id, row.content_version ?? row.version) }));
  }
  storeBaseFacts(fileId, hash, facts) {
    const row = getFile(this.sql, fileId);
    if (!row || row.deleted || row.kind !== "blob" || row.hash !== hash)
      return false;
    if (row.base_hash === hash && row.base_facts === facts)
      return false;
    this.sql.run("UPDATE files SET base_facts = ?, base_hash = ? WHERE file_id = ?", facts, hash, fileId);
    return true;
  }
  file(reader, fileId) {
    const row = getFile(this.sql, fileId);
    const level = row ? this.sharing.level(reader, row) : "hidden";
    if (!row || level === "hidden")
      throw new SyncError("not-found");
    return this.meta(reader, row, level);
  }
  commit(reader, ops, notes, facts = [], hold = null) {
    this.hold = hold;
    return ops.map((op, i) => {
      try {
        return this.sql.tx(() => this.apply(reader, op, notes, facts[i] ?? null));
      } catch (e) {
        if (e instanceof SyncError)
          return { ok: false, code: e.code, current: e.detail };
        throw e;
      }
    });
  }
  changes(reader, since) {
    const rows = this.sql.all("SELECT seq, file_id, action, path, from_path, person FROM log WHERE seq > ? AND (person IS NULL OR person = ?) ORDER BY seq LIMIT ?", since, reader.person, LIMITS.changesPage);
    const entries = [];
    for (const r of rows) {
      if (r.action === "hidden") {
        entries.push({ seq: r.seq, action: "hidden", fileId: r.file_id, path: r.path });
        continue;
      }
      const row = getFile(this.sql, r.file_id);
      if (!row)
        continue;
      const level = this.sharing.level(reader, row);
      if (level === "hidden")
        continue;
      const file = this.meta(reader, row, level);
      if (r.action === "rename")
        entries.push({ seq: r.seq, action: "rename", file, from: r.from_path ?? "" });
      else
        entries.push({ seq: r.seq, action: r.action, file });
    }
    const more = rows.length === LIMITS.changesPage;
    return { entries, next: more ? rows[rows.length - 1].seq : Math.max(since, this.head()), more };
  }
  snapshot(reader) {
    const head = this.head();
    const files = this.sql.all("SELECT * FROM files WHERE deleted = 0").map((row) => ({ row, level: this.sharing.level(reader, row) })).filter((x) => x.level !== "hidden").map((x) => this.meta(reader, x.row, x.level));
    return { files, head };
  }
  onLog = null;
  log(fileId, action, path, from = null, person = null) {
    if (action === "note")
      this.sql.run("DELETE FROM log WHERE file_id = ? AND action = 'note' AND person IS ?", fileId, person);
    this.sql.run("INSERT INTO log (file_id, action, path, from_path, person, at) VALUES (?, ?, ?, ?, ?, ?)", fileId, action, path, from, person, this.now());
    this.onLog?.(fileId);
  }
  hold = null;
  holdNew(fileId, scope, kind, owner) {
    if (scope !== "vault")
      return;
    const from = this.hold;
    const waits = kind === "blob" && !!from && (from.ahead || from.markAfter);
    const chosen = this.sql.all("SELECT note_hold AS h FROM people WHERE person_id = ?", owner)[0]?.h;
    const older = !!from && !from.markAfter;
    const holdMs = kind === "empty-note" ? chosen ?? LIMITS.holdMs : !older && (kind === "note" || waits) ? LIMITS.newFileHoldMs : LIMITS.holdMs;
    this.sql.run("UPDATE files SET hold_ms = ? WHERE file_id = ?", holdMs, fileId);
    if (from && (from.ahead || waits))
      this.sql.run("UPDATE files SET wait_device = ?, wait_mark = ? WHERE file_id = ?", from.device, from.mark, fileId);
  }
  apply(reader, op, notes, facts) {
    switch (op.op) {
      case "put":
        return this.put(reader, op, facts);
      case "note":
        return this.createNote(reader, op, notes);
      case "delete":
        return this.remove(reader, op);
      case "rename":
        return this.rename(reader, op);
      case "folder":
        this.sharing.moveFolder(reader.person, op.from, op.to);
        return { ok: true, fileId: "", version: 0 };
    }
  }
  classify(reader, path) {
    const cls = classifyPath(path, { configDir: this.configDir });
    if (!syncs(cls))
      throw new SyncError("bad-request");
    if (!mayWritePath(reader, path, this.configDir))
      throw new SyncError("forbidden");
    return cls;
  }
  taken(reader, key, path) {
    for (const row of this.sql.all("SELECT * FROM files WHERE path_key = ? AND deleted = 0", key)) {
      const level = this.sharing.level(reader, row);
      if (level !== "hidden")
        throw new SyncError("path-taken", undefined, this.meta(reader, row, level));
    }
    const plain = withoutOwner(path);
    if (plain === null)
      return;
    for (const row of this.sql.all("SELECT * FROM files WHERE path_key = ? AND deleted = 0", pathKey(plain, "vault", reader.person))) {
      const level = this.sharing.level(reader, row);
      if (level !== "hidden" && this.shownPath(reader, row).toLowerCase() === path.toLowerCase())
        throw new SyncError("path-taken", undefined, this.meta(reader, row, level));
    }
  }
  meta(reader, row, level) {
    const meta = toMeta(this.sql, row, level);
    return row.deleted ? meta : { ...meta, path: this.shownPath(reader, row) };
  }
  shownPath(reader, row) {
    const all = this.sql.all("SELECT rowid AS rid, * FROM files WHERE path_key = ? AND deleted = 0", row.path_key);
    if (all.length < 2)
      return row.path;
    const seen = all.filter((r) => r.file_id === row.file_id || this.sharing.level(reader, r) !== "hidden");
    if (seen.length < 2)
      return row.path;
    seen.sort((a, b) => (a.owner === reader.person ? 0 : 1) - (b.owner === reader.person ? 0 : 1) || a.rid - b.rid);
    if (seen[0].file_id === row.file_id)
      return row.path;
    const name = this.sql.all("SELECT name FROM people WHERE person_id = ?", row.owner)[0]?.name ?? "someone";
    const rest = seen.slice(1).filter((r) => r.owner === row.owner);
    let n = Math.max(0, rest.findIndex((r) => r.file_id === row.file_id));
    for (let tries = 0;tries < 50; tries++, n++) {
      const shown = withOwner(row.path, n > 0 ? `${name} ${n + 1}` : name);
      const holders = this.sql.all("SELECT * FROM files WHERE path_key = ? AND deleted = 0", pathKey(shown, row.scope, row.owner));
      if (!holders.some((h) => this.sharing.level(reader, h) !== "hidden"))
        return shown;
    }
    return withOwner(row.path, `${name} ${row.file_id.slice(0, 6)}`);
  }
  clashKeys(path, scope, owner) {
    const plain = withoutOwner(path);
    return plain === null ? [pathKey(path, scope, owner)] : [pathKey(path, scope, owner), pathKey(plain, scope, owner)];
  }
  touchClashes(fileId, keys, person) {
    const row = getFile(this.sql, fileId);
    const all = row ? [...keys, ...this.clashKeys(row.path, row.scope, row.owner)] : keys;
    for (const key of new Set(all)) {
      for (const other of this.sql.all("SELECT * FROM files WHERE path_key = ? AND deleted = 0 AND file_id != ?", key, fileId)) {
        this.log(other.file_id, "rename", other.path, other.path, person);
      }
    }
  }
  clashWitnesses(row, key) {
    const keys = new Set([key, ...this.clashKeys(row.path, row.scope, row.owner)]);
    const others = [...keys].flatMap((k) => this.sql.all("SELECT * FROM files WHERE path_key = ? AND deleted = 0 AND file_id != ?", k, row.file_id));
    if (!others.length)
      return [];
    const people = this.sql.all("SELECT person_id, admin FROM people WHERE removed = 0");
    return people.map((p) => ({ person: p.person_id, admin: !!p.admin })).filter((reader) => this.sharing.level(reader, row) !== "hidden" && others.some((o) => this.sharing.level(reader, o) !== "hidden")).map((r) => r.person);
  }
  tellWitnesses(fileId, key, people) {
    for (const person of people)
      this.touchClashes(fileId, [key], person);
  }
  editable(reader, fileId, base) {
    const row = getFile(this.sql, fileId);
    if (!row)
      throw new SyncError("not-found");
    const level = this.sharing.level(reader, row);
    if (level === "hidden")
      throw new SyncError("not-found");
    if (level !== "edit")
      throw new SyncError("forbidden");
    if (row.deleted || row.version !== base)
      throw new SyncError("conflict", undefined, toMeta(this.sql, row, level));
    return row;
  }
  put(reader, op, read) {
    const facts = read && "facts" in read ? read : null;
    const baseFacts = read && "base" in read ? read.base : null;
    const cls = this.classify(reader, op.path);
    if (cls === "note" && !facts)
      throw new SyncError("bad-request");
    if (this.missing(op.chunks.map((c) => c.hash)).length)
      throw new SyncError("missing-chunks");
    if (op.chunks.reduce((n, c) => n + c.size, 0) !== op.size)
      throw new SyncError("bad-request");
    const scope = scopeOf(cls);
    let fileId;
    let version;
    if (!op.fileId) {
      if (op.base !== null)
        throw new SyncError("bad-request");
      const key = pathKey(op.path, scope, reader.person);
      this.taken(reader, key, op.path);
      fileId = randomId(12);
      version = 1;
      this.sql.run("INSERT INTO files (file_id, path, scope, owner, kind, version, hash, size, mtime, path_key, content_version, base_facts, base_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)", fileId, op.path, scope, reader.person, "blob", version, op.hash, op.size, op.mtime, key, baseFacts, baseFacts === null ? null : op.hash);
      if (facts)
        this.sql.run("UPDATE files SET facts = ? WHERE file_id = ?", facts.facts, fileId);
      this.recordVersion(fileId, version, op, reader.person);
      this.holdNew(fileId, scope, "blob", reader.person);
      this.sharing.recompute(fileId, reader.person, true);
      if (facts)
        this.sharing.setEmbeds(fileId, embedsOf(facts.facts), reader.person);
      else
        this.sharing.recompute(fileId, reader.person);
    } else {
      const row = this.editable(reader, op.fileId, op.base ?? -1);
      if (row.kind !== "blob" || row.path !== op.path && this.shownPath(reader, row) !== op.path)
        throw new SyncError("bad-request");
      fileId = row.file_id;
      version = row.version + 1;
      this.sql.run("UPDATE files SET version = ?, content_version = ?, hash = ?, size = ?, mtime = ?, base_facts = ?, base_hash = ? WHERE file_id = ?", version, version, op.hash, op.size, op.mtime, baseFacts, baseFacts === null ? null : op.hash, fileId);
      this.recordVersion(fileId, version, op, reader.person);
      if (facts) {
        this.sql.run("UPDATE files SET facts = ? WHERE file_id = ?", facts.facts, fileId);
        this.sharing.recompute(fileId, reader.person);
        this.sharing.setEmbeds(fileId, embedsOf(facts.facts), reader.person);
      }
    }
    op.chunks.forEach((c, ord) => this.sql.run("INSERT INTO file_chunks (file_id, version, ord, hash, size) VALUES (?, ?, ?, ?, ?)", fileId, version, ord, c.hash, c.size));
    const stored = getFile(this.sql, fileId);
    this.log(fileId, "put", stored.path);
    if (!op.fileId)
      this.tellWitnesses(fileId, stored.path_key, this.clashWitnesses(stored, stored.path_key));
    return { ok: true, fileId, version };
  }
  createNote(reader, op, notes) {
    const cls = this.classify(reader, op.path);
    if (cls !== "note")
      throw new SyncError("bad-request");
    const scope = scopeOf(cls);
    const key = pathKey(op.path, scope, reader.person);
    this.taken(reader, key, op.path);
    const fileId = randomId(12);
    this.sql.run("INSERT INTO files (file_id, path, scope, owner, kind, version, mtime, path_key) VALUES (?, ?, ?, ?, ?, 1, ?, ?)", fileId, op.path, scope, reader.person, "note", op.mtime, key);
    const facts = notes.create(fileId, op.segments?.length ? op.segments.map(fromBase64) : [fromBase64(op.update)], op.path);
    this.sql.run("UPDATE files SET facts = ? WHERE file_id = ?", facts.facts, fileId);
    this.log(fileId, "note", op.path);
    this.tellWitnesses(fileId, key, this.clashWitnesses(getFile(this.sql, fileId), key));
    this.holdNew(fileId, scope, facts.empty || op.madeEmpty ? "empty-note" : "note", reader.person);
    this.sharing.recompute(fileId, reader.person, true);
    this.sharing.setEmbeds(fileId, embedsOf(facts.facts), reader.person);
    return { ok: true, fileId, version: 1 };
  }
  remove(reader, op) {
    const row = this.editable(reader, op.fileId, op.base);
    const witnesses = this.clashWitnesses(row, row.path_key);
    this.sql.run("UPDATE files SET deleted = 1, version = version + 1 WHERE file_id = ?", row.file_id);
    this.sql.run("UPDATE blob_versions SET replaced = ? WHERE file_id = ? AND replaced IS NULL", this.now(), row.file_id);
    this.log(row.file_id, "delete", row.path);
    this.tellWitnesses(row.file_id, row.path_key, witnesses);
    if (row.kind === "note" || row.path.toLowerCase().endsWith(".md"))
      this.sharing.setEmbeds(row.file_id, [], reader.person);
    this.sharing.dropMoved(row.owner);
    return { ok: true, fileId: row.file_id, version: row.version + 1 };
  }
  rename(reader, op) {
    const row = this.editable(reader, op.fileId, op.base);
    const cls = this.classify(reader, op.to);
    if (scopeOf(cls) !== row.scope || row.kind === "note" && cls !== "note")
      throw new SyncError("bad-request");
    if (!mayWritePath(reader, row.path, this.configDir))
      throw new SyncError("forbidden");
    const key = pathKey(op.to, row.scope, row.owner);
    if (key !== row.path_key)
      this.taken(reader, key, op.to);
    const leaving = key !== row.path_key ? this.clashWitnesses(row, row.path_key) : [];
    this.sql.run("UPDATE files SET path = ?, path_key = ?, version = version + 1 WHERE file_id = ?", op.to, key, row.file_id);
    this.log(row.file_id, "rename", op.to, row.path);
    if (key !== row.path_key) {
      this.tellWitnesses(row.file_id, row.path_key, leaving);
      this.tellWitnesses(row.file_id, key, this.clashWitnesses(getFile(this.sql, row.file_id), key));
    }
    this.sharing.recompute(row.file_id, reader.person);
    this.sharing.dropMoved(row.owner);
    return { ok: true, fileId: row.file_id, version: row.version + 1 };
  }
}
function withOwner(path, name) {
  const slash = path.lastIndexOf("/");
  const dot = path.lastIndexOf(".");
  const cut = dot > slash + 1 ? dot : path.length;
  return `${path.slice(0, cut)} (${name.replace(/[\\/:*?"<>|()]/g, "")})${path.slice(cut)}`;
}
function withoutOwner(path) {
  const m = path.match(/^(.*) \([^()/]+\)(\.[^./]+)?$/);
  return m ? m[1] + (m[2] ?? "") : null;
}
function embedsOf(facts) {
  try {
    const parsed = JSON.parse(facts);
    if (parsed.error !== undefined)
      return [];
    return Array.isArray(parsed.embeds) ? parsed.embeds.filter((e) => typeof e === "string") : [];
  } catch {
    return [];
  }
}

// src/core/sql.ts
function bytes(value) {
  if (value instanceof Uint8Array)
    return value;
  if (value instanceof ArrayBuffer)
    return new Uint8Array(value);
  throw new Error("not a blob");
}

// src/core/notes.ts
var PART_MAX = 1024 * 1024;
var TAIL_MAX = 64 * 1024;

class NoteHost {
  sql;
  loaded = new Map;
  clock = 0;
  constructor(sql) {
    this.sql = sql;
  }
  create(fileId, update, path) {
    let doc;
    try {
      doc = docFrom(update);
    } catch {
      throw new SyncError("bad-request");
    }
    this.store(fileId, update);
    this.remember(fileId, { doc, stored: 1, used: 0, cost: 0 });
    const text = textOf(doc).toString();
    return { ...factsOf2(path, text, true), empty: !text.trim() };
  }
  text(fileId) {
    return textOf(this.load(fileId).doc).toString();
  }
  state(fileId, stateVector) {
    const { doc } = this.load(fileId);
    let missing;
    try {
      missing = encodeStateAsUpdate(doc, stateVector);
    } catch {
      throw new SyncError("bad-request");
    }
    return { update: missing, sv: encodeStateVector(doc) };
  }
  apply(fileId, update, path, wasPrivate, options = {}) {
    const entry = this.load(fileId);
    const textBefore = textOf(entry.doc).toString();
    let change = null;
    const take = (made) => void (change = made);
    entry.doc.on("update", take);
    try {
      applyUpdate(entry.doc, update, "remote");
    } catch {
      this.forget(fileId);
      throw new SyncError("bad-request");
    } finally {
      entry.doc.off("update", take);
    }
    if (dropWaiting(entry.doc) && options.whole) {
      if (change)
        this.forget(fileId);
      throw new SyncError("conflict");
    }
    if (!change)
      return null;
    try {
      options.check?.(textOf(entry.doc).toString());
      if (this.store(fileId, change, true))
        entry.stored++;
      if (entry.stored >= LIMITS.compactEvery)
        this.compact(fileId, entry);
    } catch (e) {
      this.forget(fileId);
      throw e;
    }
    const text = textOf(entry.doc).toString();
    entry.cost = text.length * 2;
    this.evict();
    const textChanged = text !== textBefore;
    return { facts: textChanged && options.facts !== false ? factsOf2(path, text, wasPrivate) : null, textChanged, before: textBefore, after: text, update: change };
  }
  has(key, update) {
    const { doc } = this.load(key);
    try {
      return snapshotContainsUpdate(snapshot(doc), update);
    } catch {
      throw new SyncError("bad-request");
    }
  }
  forget(fileId) {
    this.loaded.get(fileId)?.doc.destroy();
    this.loaded.delete(fileId);
  }
  createSegment(key, update) {
    let doc;
    try {
      doc = docFrom(update);
    } catch {
      throw new SyncError("bad-request");
    }
    this.store(key, update);
    this.remember(key, { doc, stored: 1, used: 0, cost: 0 });
    return textOf(doc).toString();
  }
  stateVector(key) {
    return encodeStateVector(this.load(key).doc);
  }
  remove(key) {
    this.forget(key);
    this.sql.run("DELETE FROM note_parts WHERE file_id = ?", key);
  }
  store(fileId, update, gather = false) {
    const last = this.sql.all("SELECT MAX(upd) AS n FROM note_parts WHERE file_id = ?", fileId)[0]?.n ?? 0;
    if (gather && last > 0 && update.length < TAIL_MAX) {
      const rows = this.sql.all("SELECT part, data FROM note_parts WHERE file_id = ? AND upd = ?", fileId, last);
      if (rows.length === 1 && rows[0].part === 0) {
        const tail = bytes(rows[0].data);
        if (tail.length + update.length <= TAIL_MAX) {
          let merged = null;
          try {
            merged = mergeUpdates([tail, update]);
          } catch {}
          if (merged) {
            this.sql.run("UPDATE note_parts SET data = ? WHERE file_id = ? AND upd = ? AND part = 0", merged, fileId, last);
            return false;
          }
        }
      }
    }
    splitUpdate(update, PART_MAX).forEach((part, i) => this.sql.run("INSERT INTO note_parts (file_id, upd, part, data) VALUES (?, ?, ?, ?)", fileId, last + 1, i, part));
    return true;
  }
  compact(fileId, entry) {
    const merged = encodeStateAsUpdate(entry.doc);
    this.sql.tx(() => {
      this.sql.run("DELETE FROM note_parts WHERE file_id = ?", fileId);
      this.store(fileId, merged);
    });
    entry.stored = 1;
  }
  load(fileId) {
    const hit = this.loaded.get(fileId);
    if (hit) {
      hit.used = ++this.clock;
      return hit;
    }
    const rows = this.sql.all("SELECT upd, data FROM note_parts WHERE file_id = ? ORDER BY upd, part", fileId);
    if (!rows.length)
      throw new SyncError("not-found");
    const doc = new Doc;
    let stored = 0;
    doc.transact(() => {
      for (let i = 0;i < rows.length; ) {
        const parts = [];
        const upd = rows[i].upd;
        for (;i < rows.length && rows[i].upd === upd; i++)
          parts.push(bytes(rows[i].data));
        stored++;
        try {
          applyUpdate(doc, joinParts(parts));
        } catch {}
      }
    });
    const entry = { doc, stored, used: 0, cost: textOf(doc).length * 2 };
    this.remember(fileId, entry);
    return entry;
  }
  remember(fileId, entry) {
    dropWaiting(entry.doc);
    entry.used = ++this.clock;
    entry.cost ||= textOf(entry.doc).length * 2;
    this.loaded.set(fileId, entry);
    this.evict(fileId);
  }
  evict(keep) {
    let total = 0;
    for (const e of this.loaded.values())
      total += e.cost;
    while (total > LIMITS.noteMemoryBudget && this.loaded.size > 1) {
      let oldest = null;
      let min = Infinity;
      for (const [id, e] of this.loaded)
        if (id !== keep && e.used < min) {
          min = e.used;
          oldest = id;
        }
      if (!oldest)
        return;
      total -= this.loaded.get(oldest).cost;
      this.forget(oldest);
    }
  }
}
function dropWaiting({ store }) {
  const waited = store.pendingStructs !== null || store.pendingDs !== null;
  store.pendingStructs = null;
  store.pendingDs = null;
  return waited;
}
function factsOf2(path, text, fallback) {
  const result = readFacts(path, text);
  return { private: result.ok ? isPrivate(result.value.properties) : fallback, facts: JSON.stringify(storedFacts(result)) };
}

// src/core/segments.ts
class NoteSegments {
  sql;
  notes;
  now;
  readersOf;
  constructor(sql, notes, now = Date.now, readersOf = () => []) {
    this.sql = sql;
    this.notes = notes;
    this.now = now;
    this.readersOf = readersOf;
  }
  layout(fileId) {
    const row = this.sql.all("SELECT layout, keys FROM note_layouts WHERE file_id = ?", fileId)[0];
    return row ? { layout: row.layout, keys: JSON.parse(row.keys) } : singleLayout(fileId);
  }
  segmented(fileId) {
    return this.layout(fileId).keys[0] !== fileId;
  }
  create(fileId, updates, path) {
    if (updates.length === 1)
      return this.notes.create(fileId, updates[0], path);
    const keys = updates.map((_, i) => segmentKey(fileId, i + 1));
    updates.forEach((u, i) => {
      const text = this.notes.createSegment(keys[i], u);
      if (text.length > LIMITS.segmentHardCap)
        throw new SyncError("too-large");
    });
    this.sql.run("INSERT INTO note_layouts (file_id, layout, keys, next) VALUES (?, 1, ?, ?)", fileId, JSON.stringify(keys), keys.length + 1);
    return this.readFrom(fileId, path, 0, true);
  }
  text(fileId) {
    return this.layout(fileId).keys.map((k) => this.notes.text(k)).join("");
  }
  textUpTo(fileId, max) {
    const texts = [];
    let length = 0;
    for (const key of this.layout(fileId).keys) {
      const text = this.notes.text(key);
      length += text.length;
      if (length > max)
        return null;
      texts.push(text);
    }
    return texts.join("");
  }
  has(key, update) {
    if (!this.layout(fileOfKey(key)).keys.includes(key))
      throw new SyncError("old-epoch");
    return this.notes.has(key, update);
  }
  apply(key, update, path, wasPrivate, whole) {
    const fileId = fileOfKey(key);
    const layout = this.layout(fileId);
    const at = layout.keys.indexOf(key);
    if (at < 0)
      throw new SyncError("old-epoch");
    if (layout.keys.length === 1 && key === fileId) {
      const r = this.notes.apply(key, update, path, wasPrivate, { whole, check: (t) => this.cap(t) });
      return r && { facts: r.facts, before: r.before, after: r.after, update: r.update };
    }
    const r = this.notes.apply(key, update, path, wasPrivate, { facts: false, whole, check: (t) => this.cap(t) });
    if (!r)
      return null;
    return { facts: r.textChanged ? this.readFrom(fileId, path, at, wasPrivate) : null, before: r.before, after: r.after, update: r.update };
  }
  cap(text) {
    if (text.length > LIMITS.segmentHardCap)
      throw new SyncError("too-large");
  }
  propose(fileId, base, replace, svs, updates, path, wasPrivate) {
    const current = this.layout(fileId);
    if (current.layout !== base)
      throw new SyncError("conflict");
    const at = current.keys.indexOf(replace[0]);
    if (at < 0 || replace.length !== svs.length || replace.some((k, i) => current.keys[at + i] !== k) || !updates.length)
      throw new SyncError("bad-request");
    let oldText = "";
    replace.forEach((k, i) => {
      if (!sameVector(this.notes.stateVector(k), svs[i]))
        throw new SyncError("conflict");
      oldText += this.notes.text(k);
    });
    const docs = updates.map((u) => {
      try {
        return docFrom(u);
      } catch {
        throw new SyncError("bad-request");
      }
    });
    const newText = docs.map((d) => textOf(d).toString()).join("");
    docs.forEach((d) => d.destroy());
    if (newText !== oldText)
      throw new SyncError("bad-request");
    return this.replaceSegments(fileId, current, at, replace.length, updates, path, wasPrivate);
  }
  splitIfNear(key, path, wasPrivate) {
    const text = this.notes.text(key);
    if (text.length <= LIMITS.segmentHardCap * 3 / 4)
      return null;
    const fileId = fileOfKey(key);
    const current = this.layout(fileId);
    const at = current.keys.indexOf(key);
    const cut = splitPoint(text, at === 0);
    if (cut <= 0 || cut >= text.length)
      return null;
    return this.replaceSegments(fileId, current, at, 1, [freshUpdate(text.slice(0, cut)), freshUpdate(text.slice(cut))], path, wasPrivate);
  }
  rewrite(fileId, text, path, wasPrivate) {
    const sizes = { target: LIMITS.segmentTarget, splitAt: LIMITS.segmentSplitAt, hardCap: LIMITS.segmentHardCap };
    const pieces = text.length > sizes.splitAt ? layoutText(text, sizes) : [text];
    if (!pieces)
      throw new SyncError("too-large");
    const current = this.layout(fileId);
    return this.replaceSegments(fileId, current, 0, current.keys.length, pieces.map(freshUpdate), path, wasPrivate);
  }
  replaceSegments(fileId, current, at, count, updates, path, wasPrivate) {
    const row = this.sql.all("SELECT next FROM note_layouts WHERE file_id = ?", fileId)[0];
    let next = row?.next ?? 1;
    const fresh = updates.map(() => segmentKey(fileId, next++));
    updates.forEach((u, i) => {
      if (this.notes.createSegment(fresh[i], u).length > LIMITS.segmentHardCap)
        throw new SyncError("too-large");
    });
    const keys = [...current.keys.slice(0, at), ...fresh, ...current.keys.slice(at + count)];
    const layout = { layout: current.layout + 1, keys };
    this.sql.run(`INSERT INTO note_layouts (file_id, layout, keys, next) VALUES (?, ?, ?, ?)
			 ON CONFLICT (file_id) DO UPDATE SET layout = excluded.layout, keys = excluded.keys, next = excluded.next`, fileId, layout.layout, JSON.stringify(keys), next);
    const readers = JSON.stringify(this.readersOf(fileId));
    for (const k of current.keys.slice(at, at + count)) {
      this.notes.forget(k);
      this.sql.run("INSERT OR REPLACE INTO retired_segments (seg_key, file_id, retired, readers) VALUES (?, ?, ?, ?)", k, fileId, this.now(), readers);
      this.sql.run("DELETE FROM seg_facts WHERE seg_key = ?", k);
    }
    return { layout, facts: keys.length === 1 && keys[0] === fileId ? factsOf2(path, this.notes.text(fileId), wasPrivate) : this.readFrom(fileId, path, at, wasPrivate) };
  }
  reread(fileId, path) {
    if (!this.segmented(fileId)) {
      const text = this.notes.text(fileId);
      return { facts: factsOf2(path, text, false), chars: text.length };
    }
    const read = { chars: 0 };
    return { facts: this.readFrom(fileId, path, 0, false, read), chars: read.chars };
  }
  retiredState(key, stateVector, person) {
    const row = this.sql.all("SELECT readers FROM retired_segments WHERE seg_key = ?", key)[0];
    if (!row || !JSON.parse(row.readers).includes(person))
      throw new SyncError("not-found");
    try {
      return this.notes.state(key, stateVector);
    } finally {
      this.notes.forget(key);
    }
  }
  collectRetired(before) {
    for (const { seg_key } of this.sql.all("SELECT seg_key FROM retired_segments WHERE retired < ?", before)) {
      this.notes.remove(seg_key);
      this.sql.run("DELETE FROM retired_segments WHERE seg_key = ?", seg_key);
    }
  }
  forget(fileId) {
    for (const k of this.layout(fileId).keys)
      this.notes.forget(k);
  }
  readFrom(fileId, path, from, wasPrivate, whole) {
    const keys = this.layout(fileId).keys;
    const stored = new Map(this.sql.all("SELECT * FROM seg_facts WHERE file_id = ?", fileId).map((r) => [r.seg_key, { key: r.seg_key, start: JSON.parse(r.start_state), end: JSON.parse(r.end_state), facts: JSON.parse(r.facts) }]));
    let start = from === 0 ? START : stored.get(keys[from - 1])?.end ?? START;
    for (let i = from;i < keys.length; i++) {
      const before = stored.get(keys[i]);
      if (!whole && i > from && before && JSON.stringify(before.start) === JSON.stringify(start))
        break;
      const reader = createFactsReader(path, start);
      const text = this.notes.text(keys[i]);
      if (whole)
        whole.chars += text.length;
      reader.push(text);
      const { facts, endState } = reader.end(i === keys.length - 1);
      const seg = { key: keys[i], start, end: endState, facts: storedFacts(facts) };
      stored.set(keys[i], seg);
      this.sql.run(`INSERT INTO seg_facts (seg_key, file_id, start_state, end_state, facts) VALUES (?, ?, ?, ?, ?)
				 ON CONFLICT (seg_key) DO UPDATE SET start_state = excluded.start_state, end_state = excluded.end_state, facts = excluded.facts`, keys[i], fileId, JSON.stringify(start), JSON.stringify(endState), JSON.stringify(seg.facts));
      start = endState;
    }
    return combine(keys.map((k) => stored.get(k)), wasPrivate);
  }
}
function combine(segs, wasPrivate) {
  const all = segs.map((s) => s?.facts ?? { error: "unread" });
  const read = all.map(viewFacts);
  const bad = all.find((f, i) => read[i] === null);
  if (bad)
    return { private: wasPrivate, facts: JSON.stringify(stamp({ error: bad.error })) };
  const ok = read;
  const unread = all.find((f) => "error" in f);
  const closed = segs.findIndex((s) => s && !s.end.start && !s.end.fm && !s.end.probe);
  const uniq = (xs) => [...new Set(xs)];
  const facts = {
    properties: closed < 0 ? {} : ok[closed].properties,
    tags: uniq(ok.flatMap((f) => f.tags)),
    links: uniq(ok.flatMap((f) => f.links)),
    embeds: uniq(ok.flatMap((f) => f.embeds)),
    hasCode: ok.some((f) => f.hasCode)
  };
  if (unread)
    return { private: wasPrivate, facts: JSON.stringify(stamp({ error: unread.error, ...facts })) };
  return { private: isPrivate(facts.properties), facts: JSON.stringify(stamp(facts)) };
}
function sameVector(a, b) {
  const da = decodeStateVector(a);
  const db = decodeStateVector(b);
  if (da.size !== db.size)
    return false;
  for (const [k, v] of da)
    if (db.get(k) !== v)
      return false;
  return true;
}
function freshUpdate(text) {
  const d = new Doc;
  textOf(d).insert(0, text);
  const u = encodeStateAsUpdate(d);
  d.destroy();
  return u;
}
function splitPoint(text, first) {
  const mid = Math.floor(text.length / 2);
  const fm = first ? frontmatterBlock(text).length : 0;
  const after = text.indexOf(`
`, Math.max(mid, fm));
  if (after !== -1 && after + 1 < text.length)
    return after + 1;
  const before = text.lastIndexOf(`
`, mid);
  if (before > fm)
    return before + 1;
  let p = Math.max(mid, fm);
  if (/[\uDC00-\uDFFF]/.test(text[p] ?? ""))
    p--;
  if (text[p - 1] === "\r" && text[p] === `
`)
    p--;
  return p;
}

// src/core/facts-reread.ts
var NOTES_PER_STEP = 20;
var CHARS_PER_STEP = 2000000;
var FAILED_MAX = 100;
var isTexts = (v) => Array.isArray(v) && v.every((x) => typeof x === "string");
function isProgress(v) {
  if (!v || typeof v !== "object")
    return false;
  const p = v;
  return p.reader === FACTS_READER && (p.after === null || typeof p.after === "number") && isTexts(p.retry) && isTexts(p.failed) && isTexts(p.failedTwice);
}

class FactsReread {
  sql;
  readNote;
  finished = false;
  retried = false;
  constructor(sql, readNote) {
    this.sql = sql;
    this.readNote = readNote;
  }
  pending() {
    return !this.finished;
  }
  step() {
    if (this.finished)
      return 0;
    const tally = { changed: 0 };
    try {
      this.readBatch(tally);
    } catch (e) {
      console.error("[oxidian-server] reading notes' facts again stopped until the server restarts", e);
      this.finished = true;
    }
    return tally.changed;
  }
  readBatch(tally) {
    const progress = this.progress();
    const kept = JSON.stringify(progress);
    if (progress.after === null && !this.retried) {
      progress.retry = [...progress.retry, ...progress.failed];
      progress.failed = [];
    }
    this.retried = true;
    const retrying = progress.after === null;
    const queue = progress.after === null ? progress.retry.slice(0, NOTES_PER_STEP).map((fileId) => ({ fileId, rid: 0 })) : this.notesAfter(progress.after);
    let taken = 0;
    let chars = 0;
    for (const note of queue) {
      if (chars >= CHARS_PER_STEP)
        break;
      taken++;
      try {
        const read = this.readNote(note.fileId);
        chars += read.chars;
        if (read.changed)
          tally.changed++;
      } catch (e) {
        console.error(`[oxidian-server] reading the facts of note ${note.fileId} again failed${retrying ? " a second time; left as it is" : ""}`, e);
        const list = retrying ? progress.failedTwice : progress.failed;
        if (list.length < FAILED_MAX && !list.includes(note.fileId))
          list.push(note.fileId);
      }
    }
    if (progress.after === null)
      progress.retry = progress.retry.slice(taken);
    else
      progress.after = taken === queue.length && queue.length < NOTES_PER_STEP ? null : queue[taken - 1].rid;
    this.finished = progress.after === null && progress.retry.length === 0;
    const json = JSON.stringify(progress);
    if (json !== kept)
      this.sql.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('facts_read', ?)", json);
  }
  notesAfter(after) {
    return this.sql.all("SELECT rowid AS rid, file_id FROM files WHERE kind = 'note' AND deleted = 0 AND rowid > ? ORDER BY rowid LIMIT ?", after, NOTES_PER_STEP).map((r) => ({ fileId: r.file_id, rid: r.rid }));
  }
  progress() {
    const fresh = { reader: FACTS_READER, after: 0, retry: [], failed: [], failedTwice: [] };
    const stored = this.sql.all("SELECT value FROM meta WHERE key = 'facts_read'")[0]?.value;
    if (stored === undefined)
      return fresh;
    let parsed;
    try {
      parsed = JSON.parse(stored);
    } catch (e) {
      if (e instanceof SyntaxError)
        return fresh;
      throw e;
    }
    return isProgress(parsed) ? parsed : fresh;
  }
}

// src/core/note-history.ts
var NOTE_VERSION_EVERY_MS = 10 * 60000;
var NOTE_VERSION_MIN_GAP_MS = 60000;
var NOTE_SOURCE_QUIET_MS = 2 * 60000;
var SOURCE_WRITE_MS = 30000;
var NOTE_CUT_MIN = 200;
var NOTE_CUT_SHARE = 0.3;
var NOTE_CUT_ALWAYS = 1000;
var NOTE_VERSIONS_MAX = 100;
var NOTE_HISTORY_BYTES_MAX = 64 * 1024 * 1024;
var VAULT_HISTORY_BYTES_MAX = 2 * 1024 * 1024 * 1024;
var PART = 1024 * 1024;

class NoteHistory {
  sql;
  now;
  constructor(sql, now) {
    this.sql = sql;
    this.now = now;
  }
  due(fileId, source, cut = () => ({ removed: 0, base: 0 })) {
    const last = this.sql.all("SELECT MAX(created) AS created FROM note_versions WHERE file_id = ?", fileId)[0]?.created;
    const age = last == null ? Infinity : this.now() - last;
    if (age >= NOTE_VERSION_EVERY_MS)
      return true;
    if (age < NOTE_VERSION_MIN_GAP_MS)
      return false;
    const prev = this.lastSource(fileId);
    if (prev && prev.source !== source && this.now() - prev.at >= NOTE_SOURCE_QUIET_MS)
      return true;
    const { removed, base } = cut();
    return removed >= NOTE_CUT_ALWAYS || removed >= NOTE_CUT_MIN && removed >= base * NOTE_CUT_SHARE;
  }
  changedBy(fileId, source) {
    const now = this.now();
    const stored = this.sql.all("SELECT source, at FROM note_sources WHERE file_id = ?", fileId)[0];
    const last = this.recent.get(fileId) ?? stored;
    let write = !stored || now - stored.at >= SOURCE_WRITE_MS;
    if (!write && last && last.source !== source) {
      const switched = this.switchedAt.get(fileId);
      write = switched === undefined || now - switched >= SOURCE_WRITE_MS;
      if (write)
        this.switchedAt.set(fileId, now);
    }
    if (!write) {
      if (this.recent.has(fileId) || stored?.source !== source)
        this.recent.set(fileId, { source, at: now });
      return;
    }
    this.recent.delete(fileId);
    this.sql.run("INSERT OR REPLACE INTO note_sources (file_id, source, at) VALUES (?, ?, ?)", fileId, source, now);
  }
  switchedAt = new Map;
  recent = new Map;
  lastSource(fileId) {
    return this.recent.get(fileId) ?? this.sql.all("SELECT source, at FROM note_sources WHERE file_id = ?", fileId)[0];
  }
  keep(fileId, text, by) {
    const latest = this.sql.all("SELECT MAX(n) AS n FROM note_versions WHERE file_id = ?", fileId)[0]?.n ?? null;
    if (latest !== null && this.text(fileId, latest) === text)
      return null;
    const next = this.sql.all("SELECT next FROM note_version_next WHERE file_id = ?", fileId)[0]?.next ?? 1;
    const n = Math.max(next, (latest ?? 0) + 1);
    this.sql.run("INSERT OR REPLACE INTO note_version_next (file_id, next) VALUES (?, ?)", fileId, n + 1);
    const bytes = utf8.encode(text);
    const parts = Math.max(1, Math.ceil(bytes.length / PART));
    this.sql.run("INSERT INTO note_versions (file_id, n, created, size, by_person, parts) VALUES (?, ?, ?, ?, ?, ?)", fileId, n, this.now(), bytes.length, by, parts);
    for (let i = 0;i < parts; i++)
      this.sql.run("INSERT INTO note_version_parts (file_id, n, part, data) VALUES (?, ?, ?, ?)", fileId, n, i, bytes.slice(i * PART, (i + 1) * PART));
    const extra = this.sql.all("SELECT n FROM note_versions WHERE file_id = ? ORDER BY n DESC LIMIT -1 OFFSET ?", fileId, NOTE_VERSIONS_MAX);
    for (const e of extra)
      this.drop(fileId, e.n);
    let total = 0;
    for (const v of this.sql.all("SELECT n, size FROM note_versions WHERE file_id = ? ORDER BY n DESC", fileId)) {
      total += v.size;
      if (v.n !== n && total > NOTE_HISTORY_BYTES_MAX)
        this.drop(fileId, v.n);
    }
    let vault = this.sql.all("SELECT SUM(size) AS s FROM note_versions")[0]?.s ?? 0;
    while (vault > VAULT_HISTORY_BYTES_MAX) {
      const oldest = this.sql.all("SELECT file_id, n, size FROM note_versions ORDER BY created LIMIT 1")[0];
      if (!oldest || oldest.file_id === fileId && oldest.n === n)
        break;
      this.drop(oldest.file_id, oldest.n);
      vault -= oldest.size;
    }
    return n;
  }
  list(fileId) {
    return this.sql.all("SELECT n, created, size, by_person FROM note_versions WHERE file_id = ? ORDER BY n DESC", fileId).map((r) => ({ n: r.n, created: r.created, size: r.size, by: r.by_person }));
  }
  text(fileId, n) {
    const parts = this.sql.all("SELECT data FROM note_version_parts WHERE file_id = ? AND n = ? ORDER BY part", fileId, n);
    if (!parts.length)
      return null;
    const chunks = parts.map((p) => p.data instanceof Uint8Array ? p.data : new Uint8Array(p.data));
    const all = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
    let at = 0;
    for (const c of chunks) {
      all.set(c, at);
      at += c.length;
    }
    return new TextDecoder().decode(all);
  }
  collect(keepMs) {
    for (const v of this.sql.all("SELECT file_id, n FROM note_versions WHERE created < ?", this.now() - keepMs))
      this.drop(v.file_id, v.n);
  }
  dropFile(fileId) {
    this.sql.run("DELETE FROM note_sources WHERE file_id = ?", fileId);
    this.recent.delete(fileId);
    this.switchedAt.delete(fileId);
    this.sql.run("DELETE FROM note_version_parts WHERE file_id = ?", fileId);
    this.sql.run("DELETE FROM note_versions WHERE file_id = ?", fileId);
  }
  drop(fileId, n) {
    this.sql.run("DELETE FROM note_version_parts WHERE file_id = ? AND n = ?", fileId, n);
    this.sql.run("DELETE FROM note_versions WHERE file_id = ? AND n = ?", fileId, n);
  }
}

// src/core/people.ts
var RECOVERY = "rh:";
var ROLLBACK_FOLDERS = JSON.stringify(["Calendar"]);
var INVITE_ID = "i";
var NOTICE_COLUMNS = "id, kind, device_id, device_name, at, by_person, link";
var PHONE_LINK_PLUGIN = "0.6.2";
var PHONE_NOTICES = ["phone-link", "step-up-key"];
var PHONE_NOTICE_KINDS = new Set(PHONE_NOTICES);
var isPhoneNotice = (kind) => PHONE_NOTICE_KINDS.has(kind);

class People {
  sql;
  now;
  constructor(sql, now) {
    this.sql = sql;
    this.now = now;
  }
  isSetUp() {
    return this.sql.all("SELECT 1 FROM meta WHERE key = 'setup'").length > 0;
  }
  setup(personName, deviceName, publicKey) {
    return this.sql.tx(() => {
      if (this.isSetUp())
        throw new SyncError("already-set-up");
      this.sql.run("INSERT INTO meta (key, value) VALUES ('setup', ?)", String(this.now()));
      const personId = this.addPerson(personName, true);
      return { personId, deviceId: this.addDevice(personId, deviceName, publicKey) };
    });
  }
  invite(reader, kind, admin = false, forPerson, vaultName) {
    if (kind === "person" && !reader.admin)
      throw new SyncError("forbidden");
    let personId = null;
    if (kind !== "person") {
      personId = forPerson ?? reader.person;
      if (personId !== reader.person && !reader.admin)
        throw new SyncError("forbidden");
      const person = this.person(personId);
      if (!person || person.removed)
        throw new SyncError("not-found");
    }
    const code = randomId(18);
    this.sql.run("INSERT INTO invites (code, kind, person_id, admin, created_by, expires, created, folders, vault_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", code, kind, personId, kind === "person" && admin && reader.admin ? 1 : 0, reader.person, this.now() + (kind === "person" ? LIMITS.personInviteMs : LIMITS.inviteMs), this.now(), kind === "widget" ? ROLLBACK_FOLDERS : null, vaultName?.trim() || null);
    return code;
  }
  openInvites(reader) {
    return this.sql.all(`SELECT rowid AS id, code, kind, person_id, created_by, expires, created FROM invites
				 WHERE kind != 'recovery' AND used = 0 AND expires >= ? AND (? = 1 OR created_by = ?) ORDER BY created`, this.now(), reader.admin ? 1 : 0, reader.person).map((r) => {
      const open = { id: INVITE_ID + r.id, kind: r.kind, personId: r.person_id, expires: r.expires, created: r.created ?? 0 };
      if (r.created_by === reader.person)
        open.code = r.code;
      return open;
    });
  }
  cancelInvite(reader, codeOrId) {
    const byId = /^i\d{1,15}$/.test(codeOrId);
    const row = this.sql.all(`SELECT rowid AS id, created_by FROM invites WHERE ${byId ? "rowid" : "code"} = ? AND kind != 'recovery' AND used = 0`, byId ? Number(codeOrId.slice(INVITE_ID.length)) : codeOrId)[0];
    if (!row)
      throw new SyncError("not-found");
    if (row.created_by !== reader.person && !reader.admin)
      throw new SyncError("forbidden");
    this.sql.run("DELETE FROM invites WHERE rowid = ?", row.id);
  }
  peek(code) {
    const r = this.sql.all("SELECT kind, person_id, created_by, expires, used, vault_name FROM invites WHERE code = ? AND kind IN ('person', 'device')", code)[0];
    if (!r || r.used || r.expires < this.now() || this.person(r.created_by)?.removed)
      return null;
    const person = r.person_id ? this.person(r.person_id) : null;
    if (r.person_id && (!person || person.removed))
      return null;
    const info = {
      kind: r.kind,
      by: this.person(r.created_by)?.name ?? "",
      vaultName: r.vault_name ?? "Vault",
      expires: r.expires
    };
    if (person) {
      info.personName = person.name;
      info.personId = person.person_id;
    }
    return info;
  }
  inviteMaker(code) {
    return this.sql.all("SELECT created_by FROM invites WHERE code = ?", code)[0]?.created_by ?? null;
  }
  deviceCodePerson(code) {
    const r = this.sql.all("SELECT person_id, created_by, expires, used FROM invites WHERE code = ? AND kind = 'device'", code)[0];
    if (!r || r.used || r.expires < this.now() || this.person(r.created_by)?.removed)
      return null;
    return r.person_id;
  }
  seen(deviceId, build) {
    const now = this.now();
    this.sql.run("UPDATE devices SET last_seen = ? WHERE device_id = ? AND (last_seen IS NULL OR last_seen < ?)", now, deviceId, now - 60000);
    this.sql.run("UPDATE devices SET build = ? WHERE device_id = ? AND build IS NOT ?", build, deviceId, build);
  }
  setColor(personId, color) {
    const lower = color.toLowerCase();
    this.sql.run("UPDATE people SET color = ? WHERE person_id = ? AND color IS NOT ?", lower, personId, lower);
  }
  builds(personIds, min, companion) {
    const people = new Set(personIds);
    const rows = this.sql.all("SELECT d.person_id, d.build, d.kind FROM devices d JOIN people p ON p.person_id = d.person_id WHERE d.revoked = 0 AND p.removed = 0");
    const result = { devices: 0, behind: 0 };
    for (const d of rows) {
      if (!people.has(d.person_id))
        continue;
      let oldest = min;
      if (d.kind === "widget") {
        if (!companion)
          continue;
        oldest = companion;
      }
      result.devices++;
      if (!buildAtLeast(d.build, oldest))
        result.behind++;
    }
    return result;
  }
  setRecovery(reader, hash) {
    return this.sql.tx(() => {
      this.sql.run("DELETE FROM invites WHERE kind = 'recovery' AND person_id = ?", reader.person);
      const created = this.now();
      this.sql.run("INSERT INTO invites (code, kind, person_id, admin, created_by, expires, created) VALUES (?, 'recovery', ?, 0, ?, ?, ?)", RECOVERY + hash, reader.person, reader.person, Number.MAX_SAFE_INTEGER, created);
      return { created };
    });
  }
  recovery(reader) {
    const row = this.sql.all("SELECT created FROM invites WHERE kind = 'recovery' AND person_id = ? AND used = 0", reader.person)[0];
    return { created: row ? row.created ?? 0 : null };
  }
  notices(personId, deviceId) {
    const seen = this.sql.all("SELECT notice_seen AS n FROM devices WHERE device_id = ?", deviceId)[0]?.n ?? 0;
    return this.sql.all(`SELECT ${NOTICE_COLUMNS} FROM notices WHERE person_id = ? AND id > ? AND device_id != ?
				 AND (kind NOT IN (${PHONE_NOTICES.map(() => "?").join(", ")}) OR ? = 1) ORDER BY id LIMIT 50`, personId, seen, deviceId, ...PHONE_NOTICES, this.showsPhoneNotices(deviceId) ? 1 : 0).map((r) => this.notice(r));
  }
  showsPhoneNotices(deviceId) {
    return buildAtLeast(this.device(deviceId)?.build, PHONE_LINK_PLUGIN);
  }
  notice(r) {
    const kind = r.kind === "device-joined" || r.kind === "phone-link" || r.kind === "step-up-key" ? r.kind : "recovery-used";
    const n = { id: r.id, kind, deviceId: r.device_id, deviceName: r.device_name, at: r.at };
    if (r.by_person)
      n.by = this.person(r.by_person)?.name ?? "";
    if (kind === "phone-link" && (r.link === "device" || r.link === "person"))
      n.link = r.link;
    return n;
  }
  notePhone(personId, deviceId, notice) {
    this.sql.run("INSERT INTO notices (person_id, kind, device_id, device_name, at, link) VALUES (?, ?, ?, ?, ?, ?)", personId, notice.kind, deviceId, this.device(deviceId)?.name ?? "", this.now(), notice.kind === "phone-link" ? notice.link : null);
  }
  seeNotices(deviceId, id) {
    this.sql.run("UPDATE devices SET notice_seen = MAX(notice_seen, ?) WHERE device_id = ?", id, deviceId);
  }
  lastNotice(personId) {
    const r = this.sql.all(`SELECT ${NOTICE_COLUMNS} FROM notices WHERE person_id = ? ORDER BY id DESC LIMIT 1`, personId)[0];
    return r ? this.notice(r) : null;
  }
  cancelRecovery(reader) {
    this.sql.run("DELETE FROM invites WHERE kind = 'recovery' AND person_id = ?", reader.person);
  }
  claim(code, personName, deviceName, publicKey, recoveryHash, phone = false) {
    return this.sql.tx(() => {
      const found = this.findInvite(code, recoveryHash);
      const invite = found?.invite;
      if (found)
        code = found.code;
      if (!invite || invite.used || invite.expires < this.now())
        throw new SyncError("invite-used");
      if (invite.kind !== "recovery" && this.person(invite.created_by)?.removed)
        throw new SyncError("invite-used");
      if (phone && invite.kind !== "person" && invite.kind !== "device")
        throw new SyncError("bad-request");
      this.sql.run("UPDATE invites SET used = 1 WHERE code = ?", code);
      let personId = invite.person_id;
      if (invite.kind === "person") {
        if (!personName)
          throw new SyncError("bad-request");
        personId = this.addPerson(personName, !!invite.admin);
      } else if (!personId || this.person(personId)?.removed)
        throw new SyncError("invite-used");
      const deviceId = this.addDevice(personId, deviceName, publicKey);
      if (!phone)
        this.sql.run("UPDATE invites SET used_by = ? WHERE code = ?", deviceId, code);
      const madeByOther = invite.kind !== "person" && invite.kind !== "recovery" && invite.created_by !== personId;
      if (invite.kind === "recovery" || madeByOther)
        this.sql.run("INSERT INTO notices (person_id, kind, device_id, device_name, at, by_person) VALUES (?, ?, ?, ?, ?, ?)", personId, invite.kind === "recovery" ? "recovery-used" : "device-joined", deviceId, deviceName, this.now(), madeByOther ? invite.created_by : null);
      const name = this.person(personId).name;
      if (invite.kind === "widget") {
        this.sql.run("UPDATE devices SET kind = 'widget', folders = ? WHERE device_id = ?", ROLLBACK_FOLDERS, deviceId);
        return { personId, deviceId, personName: name };
      }
      if (phone) {
        this.sql.run("UPDATE devices SET kind = 'widget', folders = ? WHERE device_id = ?", ROLLBACK_FOLDERS, deviceId);
        const vaultCode = randomId(18);
        this.sql.run("INSERT INTO invites (code, kind, person_id, admin, created_by, expires, created, vault_name) VALUES (?, 'device', ?, 0, ?, ?, ?, ?)", vaultCode, personId, invite.kind === "person" ? personId : invite.created_by, this.now() + LIMITS.inviteMs, this.now(), invite.vault_name);
        return { personId, deviceId, personName: name, vaultCode };
      }
      return { personId, deviceId, personName: name };
    });
  }
  claimedBefore(code, publicKey, recoveryHash, phone = false) {
    if (phone)
      return null;
    const usedBy = this.findInvite(code, recoveryHash)?.invite.used_by;
    if (!usedBy)
      return null;
    const device = this.sql.all("SELECT person_id FROM devices WHERE device_id = ? AND public_key = ? AND revoked = 0", usedBy, publicKey)[0];
    if (!device)
      return null;
    return { personId: device.person_id, deviceId: usedBy, personName: this.person(device.person_id).name };
  }
  findInvite(code, recoveryHash) {
    const columns = "kind, person_id, admin, expires, used, created_by, vault_name, used_by";
    const plain = this.sql.all(`SELECT ${columns} FROM invites WHERE code = ? AND kind != 'recovery'`, code)[0];
    if (plain)
      return { invite: plain, code };
    if (!recoveryHash || !/^[0-9a-f]{64}$/.test(recoveryHash))
      return null;
    const key = RECOVERY + recoveryHash;
    const recovery = this.sql.all(`SELECT ${columns} FROM invites WHERE code = ? AND kind = 'recovery'`, key)[0];
    return recovery ? { invite: recovery, code: key } : null;
  }
  limited(deviceId) {
    return this.sql.all("SELECT kind FROM devices WHERE device_id = ?", deviceId)[0]?.kind === "widget";
  }
  stepUpKey(deviceId) {
    return this.sql.all("SELECT step_up_key AS key FROM devices WHERE device_id = ?", deviceId)[0]?.key ?? null;
  }
  setStepUpKey(deviceId, publicKey) {
    const had = this.stepUpKey(deviceId);
    if (had === publicKey)
      return false;
    if (had !== null)
      throw new SyncError("conflict");
    this.sql.run("UPDATE devices SET step_up_key = ? WHERE device_id = ?", publicKey, deviceId);
    return true;
  }
  spendStepUp(deviceId, at) {
    this.sql.run("UPDATE devices SET step_up_at = ? WHERE device_id = ?", at, deviceId);
  }
  device(deviceId) {
    return this.sql.all("SELECT * FROM devices WHERE device_id = ?", deviceId)[0] ?? null;
  }
  person(personId) {
    return this.sql.all("SELECT * FROM people WHERE person_id = ?", personId)[0] ?? null;
  }
  authorize(principal) {
    const device = this.device(principal.device);
    if (!device || device.person_id !== principal.person)
      throw new SyncError("unauthorized");
    const person = this.person(device.person_id);
    if (device.revoked || !person || person.removed)
      throw new SyncError("revoked");
    return { person: person.person_id, admin: !!person.admin };
  }
  list() {
    return {
      people: this.sql.all("SELECT * FROM people ORDER BY created").map((p) => {
        const person = { personId: p.person_id, name: p.name, admin: !!p.admin, removed: !!p.removed };
        if (p.color)
          person.color = p.color;
        return person;
      }),
      devices: this.sql.all("SELECT * FROM devices ORDER BY created").map((d) => {
        const device = { deviceId: d.device_id, personId: d.person_id, name: d.name, revoked: !!d.revoked, kind: d.kind === "widget" ? "widget" : "full" };
        if (d.last_seen)
          device.lastSeen = d.last_seen;
        if (d.build)
          device.build = d.build;
        return device;
      })
    };
  }
  revokeDevice(reader, deviceId, by) {
    const device = this.device(deviceId);
    if (!device)
      throw new SyncError("not-found");
    if (device.person_id !== reader.person && !reader.admin)
      throw new SyncError("forbidden");
    this.sql.run("UPDATE devices SET revoked = 1, revoked_by = ?, revoked_at = ? WHERE device_id = ? AND revoked = 0", by ?? null, this.now(), deviceId);
  }
  removal(deviceId) {
    const d = this.sql.all("SELECT public_key, revoked, revoked_by, revoked_at, person_id FROM devices WHERE device_id = ?", deviceId)[0];
    if (!d || !d.revoked)
      return null;
    const by = d.revoked_by ? this.device(d.revoked_by) : null;
    const byRecovery = !!d.revoked_by && this.sql.all("SELECT 1 FROM notices WHERE person_id = ? AND kind = 'recovery-used' AND device_id = ?", d.person_id, d.revoked_by).length > 0;
    return { publicKey: d.public_key, at: d.revoked_at, by: by?.name ?? null, byRecovery };
  }
  remove(reader, personId) {
    if (!reader.admin)
      throw new SyncError("forbidden");
    if (personId === reader.person)
      throw new SyncError("forbidden");
    if (!this.person(personId))
      throw new SyncError("not-found");
    this.sql.run("UPDATE people SET removed = 1 WHERE person_id = ?", personId);
    this.sql.run("UPDATE devices SET revoked = 1 WHERE person_id = ?", personId);
    this.sql.run("DELETE FROM invites WHERE created_by = ? AND used = 0 AND kind != 'recovery'", personId);
  }
  others(personId) {
    return this.sql.all("SELECT person_id FROM people WHERE removed = 0 AND person_id != ?", personId).map((r) => r.person_id);
  }
  readerFor(personId) {
    const p = this.person(personId);
    return p && !p.removed ? { person: p.person_id, admin: !!p.admin } : null;
  }
  addPerson(name, admin) {
    const id = randomId(9);
    this.sql.run("INSERT INTO people (person_id, name, admin, created) VALUES (?, ?, ?, ?)", id, name, admin ? 1 : 0, this.now());
    return id;
  }
  addDevice(personId, name, publicKey) {
    const id = randomId(9);
    const seen = this.sql.all("SELECT MAX(id) AS n FROM notices WHERE person_id = ?", personId)[0]?.n ?? 0;
    this.sql.run("INSERT INTO devices (device_id, person_id, name, public_key, created, notice_seen) VALUES (?, ?, ?, ?, ?, ?)", id, personId, name, publicKey, this.now(), seen);
    return id;
  }
}

// src/core/phone-links.ts
function normalFolder(folder) {
  return folder.replace(/^\/+|\/+$/g, "").toLowerCase();
}
function foldersCovered(own, asked) {
  const plain = (folder) => folder === "" || folder.split("/").every((part) => part !== "" && part !== "." && part !== "..");
  const mine = own.map(normalFolder).filter(plain);
  return asked.map(normalFolder).every((folder) => plain(folder) && mine.some((root) => root === "" || folder === root || folder.startsWith(`${root}/`)));
}
function storedFolders(stored) {
  const parsed = stored === null ? [] : JSON.parse(stored);
  return Array.isArray(parsed) ? parsed.filter((f) => typeof f === "string") : [];
}
function checkPhoneInvite(kind, stepUp, lastAt, own, asked) {
  if (typeof stepUp !== "number")
    throw new SyncError("forbidden");
  if (lastAt !== null && stepUp <= lastAt)
    throw new SyncError("forbidden");
  const folders = Array.isArray(asked) ? asked.filter((f) => typeof f === "string") : [];
  if (kind === "widget" && !foldersCovered(own, folders))
    throw new SyncError("forbidden");
  return stepUp;
}
var QUIET_STEP_UP_KEY_MS = 10 * 60000;
function lateStepUpKey(joined, now) {
  return now - joined > QUIET_STEP_UP_KEY_MS;
}
function presyncReader(people, p, code) {
  const reader = people.authorize(p);
  if (!people.limited(p.device))
    throw new SyncError("forbidden");
  if (typeof code !== "string" || people.deviceCodePerson(code) !== reader.person)
    throw new SyncError("invite-used");
  return reader;
}

// src/core/join-folders.ts
function topFolders(files) {
  const byKey = new Map;
  for (const { path, size } of files) {
    const slash = path.indexOf("/");
    if (slash <= 0)
      continue;
    const name = path.slice(0, slash);
    if (name.startsWith("."))
      continue;
    const key = name.toLowerCase();
    const folder = byKey.get(key);
    if (!folder) {
      byKey.set(key, { name, files: 1, bytes: size });
      continue;
    }
    folder.files++;
    folder.bytes += size;
    if (name < folder.name)
      folder.name = name;
  }
  return [...byKey.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).slice(0, LIMITS.joinFoldersMax).map(([, folder]) => folder);
}
function joinFiles(files, max = LIMITS.joinFilesMax) {
  const shown = files.map(({ path, size }) => ({ path, size, keys: path.toLowerCase().split("/") })).filter((f) => f.keys.every((part) => part !== "" && !part.startsWith("."))).sort((a, b) => byParts(a.keys, b.keys) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const listing = { files: shown.slice(0, max).map(({ path, size }) => ({ path, size })) };
  if (shown.length > max)
    listing.filesTruncated = true;
  return listing;
}
function nestedFolders(files) {
  const byKey = new Map;
  for (const { path, size } of files) {
    const parts = path.split("/");
    let parent = "";
    for (const name of parts.slice(0, -1)) {
      if (!name || name.startsWith("."))
        break;
      const key = parent ? `${parent}/${name.toLowerCase()}` : name.toLowerCase();
      const folder = byKey.get(key);
      if (!folder)
        byKey.set(key, { keys: key.split("/"), parent, name, files: 1, bytes: size });
      else {
        folder.files++;
        folder.bytes += size;
        if (name < folder.name)
          folder.name = name;
      }
      parent = key;
    }
  }
  const { kept, cut } = wholeLevels([...byKey.values()], LIMITS.joinFoldersMax);
  const pathOf = new Map;
  return kept.sort(byPath).map((folder) => {
    const key = folder.keys.join("/");
    const path = folder.parent ? `${pathOf.get(folder.parent)}/${folder.name}` : folder.name;
    pathOf.set(key, path);
    const listed = { path, name: folder.name, files: folder.files, bytes: folder.bytes };
    if (cut.has(key))
      listed.more = true;
    return listed;
  });
}
function wholeLevels(folders, max) {
  const byDepth = new Map;
  for (const folder of folders) {
    const level = byDepth.get(folder.keys.length);
    if (level)
      level.push(folder);
    else
      byDepth.set(folder.keys.length, [folder]);
  }
  const kept = (byDepth.get(1) ?? []).sort(byPath).slice(0, max);
  for (let depth = 2;byDepth.has(depth); depth++) {
    const level = byDepth.get(depth);
    if (kept.length + level.length > max)
      return { kept, cut: new Set(level.map((f) => f.parent)) };
    kept.push(...level);
  }
  return { kept, cut: new Set };
}
function byPath(a, b) {
  return byParts(a.keys, b.keys);
}
function byParts(a, b) {
  const shared = Math.min(a.length, b.length);
  for (let i = 0;i < shared; i++)
    if (a[i] !== b[i])
      return a[i] < b[i] ? -1 : 1;
  return a.length - b.length;
}

// src/core/chunk-bundle.ts
function readableChunkSizes(files, sql, reader, hashes) {
  const unique = [...new Set(hashes)];
  if (!unique.length)
    return [];
  const held = new Map(sql.all(`SELECT hash, size FROM chunks WHERE hash IN (${unique.map(() => "?").join(",")})`, ...unique).map((r) => [r.hash, r.size]));
  const sizes = new Map(unique.map((hash) => [hash, held.has(hash) && files.canReadChunk(reader, hash) ? held.get(hash) : null]));
  return hashes.map((hash) => sizes.get(hash) ?? null);
}

// ../packages/access/src/index.ts
function compileRule(rule) {
  if (!(rule.level in LEVEL_ORDER))
    return { ok: false, error: "unknown level" };
  const parsed = parseFilter(rule.filter, "rule");
  if (!parsed.ok)
    return { ok: false, error: parsed.error.error };
  return { ok: true, rule: { ...rule, ast: parsed.value } };
}
var loosest = (levels) => levels.reduce((a, b) => LEVEL_ORDER[a] >= LEVEL_ORDER[b] ? a : b, "hidden");
function accessFor(person, file, rules, previous) {
  if (file.scope === "person")
    return file.owner === person ? "edit" : "hidden";
  if (file.owner === person)
    return "edit";
  if ("error" in file.facts)
    return previous ?? "hidden";
  if (isPrivate(file.facts.properties))
    return "hidden";
  let level = "edit";
  for (const rule of rules) {
    if (rule.owner !== file.owner)
      continue;
    if (rule.who !== "everyone" && !rule.who.includes(person))
      continue;
    const match = matchesOrError(rule.ast, { path: file.path, facts: file.facts }, {});
    if (!match.ok)
      return "hidden";
    if (match.value)
      level = stricter(level, rule.level);
  }
  return level;
}
function attachmentAccess(person, file, rules, embedders, previous) {
  const own = accessFor(person, file, rules, previous);
  if (file.owner === person || embedders === null)
    return own;
  if (embedders.length === 0)
    return stricter(own, previous ?? "hidden");
  return stricter(own, loosest(embedders));
}

// src/core/sharing.ts
var SETTING_RULE = "setting:";
var REREAD = /* @__PURE__ */ Symbol("read again by a newer reader");
var TRUE_AST = { expr: { k: "lit", v: true }, source: "true" };

class Sharing {
  sql;
  files;
  people;
  configDir;
  now;
  cache = new Map;
  settingCache = new Map;
  constructor(sql, files, people, configDir, now) {
    this.sql = sql;
    this.files = files;
    this.people = people;
    this.configDir = configDir;
    this.now = now;
  }
  level(reader, row) {
    const stored = row.scope === "person" || row.owner === reader.person ? null : this.sql.all("SELECT level FROM access WHERE file_id = ? AND person_id = ?", row.file_id, reader.person)[0]?.level ?? "hidden";
    return levelFor(reader, row, this.configDir, stored);
  }
  readers(row) {
    if (row.scope === "person")
      return [row.owner];
    const others = this.sql.all("SELECT person_id FROM access WHERE file_id = ? AND person_id != ? AND (level != 'hidden' OR COALESCE(pending, 'hidden') != 'hidden')", row.file_id, row.owner).map((r) => r.person_id);
    return [row.owner, ...others];
  }
  rules(owner) {
    let hit = this.cache.get(owner);
    if (!hit) {
      hit = this.sql.all("SELECT * FROM rules WHERE owner = ? ORDER BY ord", owner).map((r) => {
        const c = compileRule({ id: r.rule_id, owner, filter: JSON.parse(r.filter), who: JSON.parse(r.who), level: r.level });
        const rule = c.ok ? c.rule : { id: r.rule_id, owner, filter: "", who: JSON.parse(r.who), level: "hidden", ast: { expr: { k: "lit", v: true }, source: "true" } };
        return { ...rule, from: r.scope ?? undefined };
      });
      this.cache.set(owner, hit);
    }
    return hit;
  }
  listRules(owner) {
    return this.rules(owner).filter((r) => !r.from).map(({ ast: _ast, from: _from, ...rule }) => rule);
  }
  setRules(owner, rules) {
    const compiled = rules.map((r) => compileRule({ ...r, owner, id: r.id || randomId(6) }));
    if (compiled.some((c) => !c.ok))
      throw new SyncError("bad-request");
    this.sql.tx(() => {
      this.sql.run("DELETE FROM rules WHERE owner = ? AND scope IS NULL", owner);
      compiled.forEach((c, ord) => {
        if (!c.ok)
          return;
        this.sql.run("INSERT OR REPLACE INTO rules (rule_id, owner, filter, who, level, ord) VALUES (?, ?, ?, ?, ?, ?)", c.rule.id, owner, JSON.stringify(c.rule.filter), JSON.stringify(c.rule.who), c.rule.level, ord);
      });
      this.cache.delete(owner);
      for (const row of this.sql.all("SELECT * FROM files WHERE owner = ? AND deleted = 0 AND scope = 'vault'", owner)) {
        this.recompute(row.file_id, owner);
      }
    });
  }
  settingRows(owner) {
    let hit = this.settingCache.get(owner);
    if (!hit) {
      hit = this.sql.all("SELECT * FROM path_settings WHERE owner = ? ORDER BY kind, target_key", owner);
      this.settingCache.set(owner, hit);
    }
    return hit;
  }
  pathSettings(owner) {
    return this.settingRows(owner).filter((s) => !s.scope && !s.moving).map((s) => ({ kind: s.kind, target: s.target, level: s.level }));
  }
  setPathSetting(owner, kind, target, level) {
    const resolved = kind === "file" ? this.ownFile(owner, target) : this.folderTarget(target);
    const key = kind === "file" ? resolved : resolved.toLowerCase();
    this.sql.tx(() => {
      this.sql.run("DELETE FROM path_settings WHERE owner = ? AND kind = ? AND target_key = ? AND scope = '' AND moving = 0", owner, kind, key);
      if (level) {
        this.sql.run("INSERT OR REPLACE INTO path_settings (owner, kind, target, target_key, level) VALUES (?, ?, ?, ?, ?)", owner, kind, resolved, key, level);
      }
      this.settingCache.delete(owner);
      const rows = kind === "file" ? [getFile(this.sql, resolved)] : this.ownFilesIn(owner, resolved);
      for (const row of rows)
        this.recompute(row.file_id, owner);
    });
  }
  moveFolder(owner, from, to) {
    const fromPath = this.folderTarget(from);
    const toPath = this.folderTarget(to);
    const fromKey = fromPath.toLowerCase();
    const moving = this.settingRows(owner).filter((s) => s.kind === "folder" && !s.moving && (s.target_key === fromKey || s.target_key.startsWith(fromKey + "/")));
    for (const s of moving) {
      const target = toPath + s.target.slice(fromPath.length);
      const key = target.toLowerCase();
      if (key === s.target_key) {
        this.sql.run("UPDATE path_settings SET target = ? WHERE owner = ? AND kind = ? AND target_key = ? AND scope = ?", target, owner, "folder", key, s.scope);
        continue;
      }
      this.sql.run(`INSERT INTO path_settings (owner, kind, target, target_key, level, scope) VALUES (?, ?, ?, ?, ?, ?)
				 ON CONFLICT (owner, kind, target_key, scope) DO UPDATE SET target = excluded.target, level = excluded.level, moving = 0`, owner, "folder", target, key, s.level, s.scope);
      this.sql.run("UPDATE path_settings SET moving = 1 WHERE owner = ? AND kind = ? AND target_key = ? AND scope = ?", owner, "folder", s.target_key, s.scope);
    }
    this.settingCache.delete(owner);
    if (!moving.length)
      return;
    for (const row of this.ownFilesIn(owner, toPath))
      this.recompute(row.file_id, owner);
    this.dropMoved(owner);
  }
  dropMoved(owner) {
    const done = this.settingRows(owner).filter((s) => s.moving && !this.ownFilesIn(owner, s.target).length);
    for (const s of done)
      this.sql.run("DELETE FROM path_settings WHERE owner = ? AND kind = ? AND target_key = ? AND scope = ?", owner, s.kind, s.target_key, s.scope);
    if (done.length)
      this.settingCache.delete(owner);
  }
  settingsCovering(row) {
    const from = handedFrom(row);
    const path = row.path.toLowerCase();
    return this.settingRows(row.owner).filter((s) => !s.scope || from.includes(s.scope)).filter((s, i, all) => all.findIndex((o) => o.kind === s.kind && o.target_key === s.target_key) === i).filter((s) => s.kind === "file" ? s.target === row.file_id : path.startsWith(s.target_key + "/")).map((s) => ({ kind: s.kind, target: s.target, level: s.level }));
  }
  rulesMatching(row) {
    const facts = factsOf3(row);
    if ("error" in facts)
      return [];
    return this.rulesFor(row).filter((r) => !r.id.startsWith(SETTING_RULE)).filter((r) => {
      const m = matchesOrError(r.ast, { path: row.path, facts }, {});
      return !m.ok || m.value;
    }).map((r) => r.id);
  }
  ownFile(owner, fileId) {
    const row = getFile(this.sql, fileId);
    if (!row || row.deleted || row.scope !== "vault")
      throw new SyncError("not-found");
    const config = this.configDir.toLowerCase();
    const lower = row.path.toLowerCase();
    if (row.owner === owner && (lower === config || lower.startsWith(config + "/")))
      throw new SyncError("bad-request");
    if (row.owner !== owner) {
      const reader = this.people.readerFor(owner);
      throw new SyncError(reader && this.level(reader, row) !== "hidden" ? "forbidden" : "not-found");
    }
    return row.file_id;
  }
  folderTarget(target) {
    const path = target.replace(/\/+$/, "");
    const lower = path.toLowerCase();
    const config = this.configDir.toLowerCase();
    if (!path || path.startsWith("/") || path.split("/").some((s) => s === "" || s === "." || s === ".."))
      throw new SyncError("bad-request");
    if (lower === config || lower.startsWith(config + "/"))
      throw new SyncError("bad-request");
    return path;
  }
  ownFilesIn(owner, folder) {
    const prefix = pathKey(folder, "vault", owner) + "/";
    const end = prefix.slice(0, -1) + "0";
    return this.sql.all("SELECT * FROM files WHERE owner = ? AND deleted = 0 AND scope = 'vault' AND path_key >= ? AND path_key < ?", owner, prefix, end);
  }
  recompute(fileId, editor, created = false) {
    const row = getFile(this.sql, fileId);
    if (!row || row.deleted || row.scope === "person")
      return [];
    if (created)
      this.sql.run("UPDATE files SET created = ? WHERE file_id = ?", this.now(), fileId);
    else if (editor !== null && editor === row.owner)
      this.typed(row, editor);
    const tightened = [];
    for (const person of this.people.others(row.owner)) {
      const prev = this.row(fileId, person);
      const target = this.target(person, row, prev?.level ?? null);
      if (!prev) {
        if (this.heldBack(fileId) || editor === REREAD && target !== "hidden") {
          this.write(fileId, person, "hidden", null, null, 1);
          continue;
        }
        if (created)
          this.write(fileId, person, "hidden", target === "hidden" ? null : target, target === "hidden" ? null : this.now() + this.holdOf(row), 0);
        else if (target !== "hidden" && this.waiting(fileId)) {
          this.write(fileId, person, "hidden", target, this.now() + this.holdOf(row), 0);
        } else {
          this.write(fileId, person, target, null, null, 0);
          if (target !== "hidden") {
            this.files.log(fileId, row.kind === "note" ? "note" : "put", row.path, null, person);
            this.files.touchClashes(fileId, [row.path_key], person);
          }
        }
        continue;
      }
      if (LEVEL_ORDER[target] < LEVEL_ORDER[prev.level]) {
        this.write(fileId, person, target, null, null, 0);
        if (target === "hidden") {
          this.files.log(fileId, "hidden", row.path, null, person);
          this.files.touchClashes(fileId, [row.path_key], person);
        }
        tightened.push(person);
      } else if (target === prev.level) {
        if (prev.pending || prev.held)
          this.write(fileId, person, prev.level, null, null, 0);
      } else if (prev.held) {} else if (editor === row.owner || editor === null) {
        this.write(fileId, person, prev.level, target, this.now() + (this.newFileHeld(row) ? this.holdOf(row) : LIMITS.loosenQuietMs), 0);
      } else if (prev.pending) {} else {
        this.write(fileId, person, prev.level, null, null, 1);
      }
    }
    if (row.kind === "note")
      for (const pic of this.embeddedBy(row))
        this.recompute(pic, editor);
    return tightened;
  }
  addPerson(person) {
    const now = this.now();
    const rows = this.sql.all("SELECT * FROM files WHERE deleted = 0 AND scope = 'vault' AND owner != ?", person);
    rows.sort((a, b) => Number(!this.isNote(a)) - Number(!this.isNote(b)));
    for (const row of rows) {
      if (this.row(row.file_id, person))
        continue;
      if (this.heldBack(row.file_id)) {
        this.write(row.file_id, person, "hidden", null, null, 1);
        continue;
      }
      const target = this.target(person, row, null);
      const holdEnds = row.created + this.holdOf(row);
      if (this.newFileHeld(row) && target !== "hidden")
        this.write(row.file_id, person, "hidden", target, Math.max(holdEnds, now + 1), 0);
      else
        this.write(row.file_id, person, target, null, null, 0);
    }
  }
  handOverRules(from, to) {
    const last = this.sql.all("SELECT MAX(ord) AS n FROM rules WHERE owner = ?", to)[0]?.n ?? -1;
    this.sql.run("UPDATE rules SET owner = ?, ord = ord + ?, scope = COALESCE(scope, ?) WHERE owner = ?", to, last + 1, from, from);
    this.sql.run("UPDATE OR IGNORE path_settings SET owner = ?, scope = CASE WHEN scope = '' THEN ? ELSE scope END WHERE owner = ?", to, from, from);
    this.sql.run("DELETE FROM path_settings WHERE owner = ?", from);
    this.settingCache.delete(from);
    this.settingCache.delete(to);
    this.cache.delete(from);
    this.cache.delete(to);
  }
  release(fileId, owner) {
    const row = getFile(this.sql, fileId);
    if (!row || row.owner !== owner)
      throw new SyncError("forbidden");
    this.sql.run("UPDATE access SET held = 0 WHERE file_id = ?", fileId);
    this.sql.run("UPDATE files SET wait_device = NULL, wait_mark = NULL WHERE file_id = ?", fileId);
    this.recompute(fileId, owner);
  }
  tick() {
    const due = this.sql.all("SELECT * FROM access WHERE loosen_at IS NOT NULL AND loosen_at <= ?", this.now());
    let opened = 0;
    for (const a of due) {
      this.sql.tx(() => {
        const row = getFile(this.sql, a.file_id);
        if (!row || row.deleted) {
          this.write(a.file_id, a.person_id, a.level, null, null, 0);
          return;
        }
        const fresh = this.target(a.person_id, row, a.level);
        const target = a.pending && LEVEL_ORDER[a.pending] < LEVEL_ORDER[fresh] ? a.pending : fresh;
        this.write(a.file_id, a.person_id, target, null, null, 0);
        if (target === "hidden" && a.level !== "hidden") {
          this.files.log(a.file_id, "hidden", row.path, null, a.person_id);
          this.files.touchClashes(a.file_id, [row.path_key], a.person_id);
        }
        if (a.level === "hidden" && target !== "hidden") {
          this.files.log(a.file_id, row.kind === "note" ? "note" : "put", row.path, null, a.person_id);
          this.files.touchClashes(a.file_id, [row.path_key], a.person_id);
          opened++;
        }
        if (row.kind === "note")
          for (const pic of this.embeddedBy(row))
            this.recompute(pic, null);
      });
    }
    return opened;
  }
  marked(device, mark) {
    const now = this.now();
    for (const row of this.sql.all("SELECT file_id, hold_ms FROM files WHERE wait_device = ? AND wait_mark <= ?", device, mark)) {
      this.sql.run("UPDATE files SET wait_device = NULL, wait_mark = NULL, created = ? WHERE file_id = ?", now, row.file_id);
      this.sql.run("UPDATE access SET loosen_at = ? WHERE file_id = ? AND pending IS NOT NULL AND loosen_at IS NULL", now + this.holdOf(row), row.file_id);
    }
  }
  closed(fileId, person) {
    const row = getFile(this.sql, fileId);
    if (!row || row.deleted || row.owner !== person || row.wait_device || !this.newFileHeld(row))
      return false;
    const waiting = this.sql.all("SELECT COUNT(*) AS n FROM access WHERE file_id = ? AND pending IS NOT NULL", fileId)[0].n;
    if (!waiting)
      return false;
    const now = this.now();
    this.sql.run("UPDATE files SET created = ? WHERE file_id = ?", now - this.holdOf(row), fileId);
    this.sql.run("UPDATE access SET loosen_at = ? WHERE file_id = ? AND pending IS NOT NULL", now, fileId);
    return true;
  }
  typed(row, person) {
    if (row.owner !== person || row.scope !== "vault" || row.wait_device || !this.newFileHeld(row))
      return;
    const now = this.now();
    const ends = now + this.holdOf(row);
    this.sql.run("UPDATE files SET created = ? WHERE file_id = ?", now, row.file_id);
    this.sql.run("UPDATE access SET loosen_at = ? WHERE file_id = ? AND pending IS NOT NULL AND loosen_at IS NOT NULL AND loosen_at < ?", ends, row.file_id, ends);
  }
  holdOf(row) {
    return row.hold_ms ?? LIMITS.holdMs;
  }
  heldFiles(owner) {
    const rows = this.sql.all(`SELECT f.*, d.name AS device_name,
				EXISTS (SELECT 1 FROM access a WHERE a.file_id = f.file_id AND a.held = 1) AS held_any
			 FROM files f LEFT JOIN devices d ON d.device_id = f.wait_device
			 WHERE f.owner = ? AND f.deleted = 0 AND f.scope = 'vault'
			   AND (f.wait_device IS NOT NULL OR EXISTS (SELECT 1 FROM access a WHERE a.file_id = f.file_id AND a.held = 1))
			 ORDER BY f.path`, owner);
    return rows.map((r) => ({
      fileId: r.file_id,
      path: r.path,
      reason: r.wait_device ? "waiting" : "held",
      device: r.wait_device ? r.device_name ?? "a removed device" : null,
      embedded: this.isNote(r) || this.embedders(r).length > 0
    }));
  }
  newFileHeld(row) {
    return row.created + this.holdOf(row) > this.now() || !!row.wait_device;
  }
  heldBack(fileId) {
    return this.sql.all("SELECT COUNT(*) AS n FROM access WHERE file_id = ? AND held = 1", fileId)[0].n > 0;
  }
  waiting(fileId) {
    return !!this.sql.all("SELECT wait_device AS w FROM files WHERE file_id = ?", fileId)[0]?.w;
  }
  nextDue() {
    return this.sql.all("SELECT MIN(loosen_at) AS t FROM access WHERE loosen_at IS NOT NULL")[0]?.t ?? null;
  }
  setEmbeds(noteId, embeds, editor) {
    const before = this.embeddedByIds(noteId);
    this.sql.run("DELETE FROM embeds WHERE note_id = ?", noteId);
    for (const target of new Set(embeds.map(normaliseTarget)))
      this.sql.run("INSERT INTO embeds (note_id, target) VALUES (?, ?)", noteId, target);
    const after = this.embeddedByIds(noteId);
    for (const id of after)
      this.sql.run("UPDATE files SET embedded_ever = 1 WHERE file_id = ?", id);
    for (const id of new Set([...before, ...after]))
      this.recompute(id, editor);
  }
  target(person, row, previous) {
    const reader = this.people.readerFor(person);
    return this.levelBy(person, row, previous, (n) => reader ? this.level(reader, n) : "hidden");
  }
  rulesFor(row) {
    const from = handedFrom(row);
    const rules = this.rules(row.owner).filter((r) => !r.from || from.includes(r.from));
    for (const s of this.settingsCovering(row)) {
      rules.push({ id: `${SETTING_RULE}${s.kind}:${s.target}`, owner: row.owner, filter: "true", who: "everyone", level: s.level, ast: TRUE_AST });
    }
    return rules;
  }
  isNote(row) {
    return row.kind === "note" || classifyPath(row.path, { configDir: this.configDir }) === "note";
  }
  levelBy(person, row, previous, noteLevel) {
    if (row.scope === "vault" && row.owner !== person && this.settingsCovering(row).length)
      return "hidden";
    const file = { path: row.path, owner: row.owner, scope: row.scope, facts: factsOf3(row) };
    const rules = this.rulesFor(row);
    if (this.isNote(row))
      return accessFor(person, file, rules, previous);
    const embedders = this.embedders(row);
    if (!embedders.length)
      return attachmentAccess(person, file, rules, row.embedded_ever ? [] : null, previous);
    return attachmentAccess(person, file, rules, embedders.map(noteLevel), previous);
  }
  previewNewcomer() {
    const levels = this.newcomerLevels();
    const counts = { files: levels.length, edit: 0, read: 0, hidden: 0 };
    for (const { level } of levels)
      counts[level]++;
    return counts;
  }
  newcomerLevels() {
    const ghost = "\x00newcomer";
    const rows = this.sql.all("SELECT * FROM files WHERE deleted = 0 AND scope = 'vault'");
    const notes = new Map;
    const held = (row) => this.heldBack(row.file_id);
    for (const row of rows)
      if (this.isNote(row))
        notes.set(row.file_id, held(row) ? "hidden" : this.levelBy(ghost, row, null, () => "hidden"));
    return rows.map((row) => ({
      row,
      level: notes.get(row.file_id) ?? (held(row) ? "hidden" : this.levelBy(ghost, row, null, (n) => notes.get(n.file_id) ?? "hidden"))
    }));
  }
  embedders(row) {
    return this.sql.all(`SELECT f.*, e.target FROM embeds e JOIN files f ON f.file_id = e.note_id WHERE f.deleted = 0 AND f.owner = ?
				 AND (e.target = ? OR e.target = ?)`, row.owner, row.path.toLowerCase(), baseName2(row.path).toLowerCase()).filter((n) => this.resolve(n.target, row.owner).includes(row.file_id));
  }
  embeddedBy(note) {
    return this.embeddedByIds(note.file_id);
  }
  embeddedByIds(noteId) {
    const note = getFile(this.sql, noteId);
    if (!note)
      return [];
    const targets = this.sql.all("SELECT target FROM embeds WHERE note_id = ?", noteId).map((r) => r.target);
    return [...new Set(targets.flatMap((target) => this.resolve(target, note.owner)))];
  }
  resolve(target, owner) {
    const escaped = target.replace(/[%_\\]/g, (c) => "\\" + c);
    const exact = this.sql.all("SELECT file_id FROM files WHERE deleted = 0 AND kind = 'blob' AND owner = ? AND path_key LIKE ? ESCAPE '\\' AND path_key NOT LIKE '%.md'", owner, "%\x00" + escaped);
    if (exact.length || target.includes("/"))
      return exact.map((r) => r.file_id);
    const named = this.sql.all("SELECT file_id, owner FROM files WHERE deleted = 0 AND (path_key LIKE ? ESCAPE '\\' OR path_key LIKE ? ESCAPE '\\')", "%\x00" + escaped, "%/" + escaped);
    return named.length === 1 && named[0].owner === owner ? [named[0].file_id] : [];
  }
  row(fileId, person) {
    return this.sql.all("SELECT * FROM access WHERE file_id = ? AND person_id = ?", fileId, person)[0] ?? null;
  }
  write(fileId, person, level, pending, loosenAt, held) {
    if (pending !== null && loosenAt !== null && this.waiting(fileId))
      loosenAt = null;
    this.sql.run(`INSERT INTO access (file_id, person_id, level, pending, loosen_at, held) VALUES (?, ?, ?, ?, ?, ?)
			 ON CONFLICT (file_id, person_id) DO UPDATE SET level = excluded.level, pending = excluded.pending,
			 loosen_at = excluded.loosen_at, held = excluded.held`, fileId, person, level, pending, loosenAt, held);
  }
}
var baseName2 = (path) => path.slice(path.lastIndexOf("/") + 1);
function factsOf3(row) {
  if (!row.facts)
    return row.kind === "note" ? { error: "unread" } : EMPTY_FACTS;
  try {
    const parsed = JSON.parse(row.facts);
    return parsed;
  } catch {
    return { error: "unreadable" };
  }
}
function normaliseTarget(target) {
  return target.split("#")[0].split("|")[0].trim().replace(/^\.?\//, "").toLowerCase();
}

// src/core/schema.ts
var MIGRATIONS = [
  `
	CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
	CREATE TABLE people (
		person_id TEXT PRIMARY KEY, name TEXT NOT NULL, admin INTEGER NOT NULL DEFAULT 0,
		removed INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
	);
	CREATE TABLE devices (
		device_id TEXT PRIMARY KEY, person_id TEXT NOT NULL, name TEXT NOT NULL, public_key TEXT NOT NULL,
		revoked INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
	);
	CREATE TABLE invites (
		code TEXT PRIMARY KEY, kind TEXT NOT NULL, person_id TEXT, admin INTEGER NOT NULL DEFAULT 0,
		created_by TEXT NOT NULL, expires INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0
	);
	CREATE TABLE files (
		file_id TEXT PRIMARY KEY, path TEXT NOT NULL, scope TEXT NOT NULL, owner TEXT NOT NULL, kind TEXT NOT NULL,
		version INTEGER NOT NULL, hash TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL DEFAULT 0,
		mtime INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0,
		facts TEXT, path_key TEXT NOT NULL, embedded_ever INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL DEFAULT 0
	);
	CREATE UNIQUE INDEX files_live_path ON files (path_key) WHERE deleted = 0;
	CREATE TABLE file_chunks (file_id TEXT NOT NULL, version INTEGER NOT NULL, ord INTEGER NOT NULL, hash TEXT NOT NULL, size INTEGER NOT NULL, PRIMARY KEY (file_id, version, ord));
	CREATE INDEX file_chunks_hash ON file_chunks (hash);
	CREATE TABLE chunks (hash TEXT PRIMARY KEY, size INTEGER NOT NULL, created INTEGER NOT NULL);
	CREATE TABLE log (
		seq INTEGER PRIMARY KEY AUTOINCREMENT, file_id TEXT NOT NULL, action TEXT NOT NULL, path TEXT NOT NULL,
		from_path TEXT, person TEXT, at INTEGER NOT NULL
	);
	CREATE INDEX log_file ON log (file_id, action);
	CREATE TABLE note_parts (file_id TEXT NOT NULL, upd INTEGER NOT NULL, part INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY (file_id, upd, part));
	CREATE TABLE access (
		file_id TEXT NOT NULL, person_id TEXT NOT NULL, level TEXT NOT NULL, pending TEXT, loosen_at INTEGER,
		held INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (file_id, person_id)
	);
	CREATE INDEX access_loosen ON access (loosen_at) WHERE loosen_at IS NOT NULL;
	CREATE TABLE rules (
		rule_id TEXT NOT NULL, owner TEXT NOT NULL, filter TEXT NOT NULL, who TEXT NOT NULL, level TEXT NOT NULL,
		ord INTEGER NOT NULL, PRIMARY KEY (owner, rule_id)
	);
	CREATE TABLE embeds (note_id TEXT NOT NULL, target TEXT NOT NULL, PRIMARY KEY (note_id, target));
	CREATE INDEX embeds_target ON embeds (target);
	`,
  (sql) => {
    addColumn(sql, "files", "handed_from", "TEXT");
    addColumn(sql, "rules", "scope", "TEXT");
  },
  (sql) => {
    addColumn(sql, "devices", "applied_mark", "INTEGER NOT NULL DEFAULT 0");
    addColumn(sql, "files", "wait_device", "TEXT");
    addColumn(sql, "files", "wait_mark", "INTEGER");
  },
  `
	CREATE TABLE IF NOT EXISTS subscriptions (
		device_id TEXT NOT NULL, sub_id TEXT NOT NULL, person_id TEXT NOT NULL, spec TEXT NOT NULL,
		recheck_at INTEGER, version INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (device_id, sub_id)
	);
	CREATE TABLE IF NOT EXISTS sub_items (
		device_id TEXT NOT NULL, sub_id TEXT NOT NULL, file_id TEXT NOT NULL, sig TEXT NOT NULL, item TEXT NOT NULL,
		PRIMARY KEY (device_id, sub_id, file_id)
	);
	CREATE INDEX IF NOT EXISTS sub_items_file ON sub_items (file_id)
	`,
  (sql) => addColumn(sql, "devices", "push_token", "TEXT"),
  (sql) => {
    addColumn(sql, "devices", "last_wake", "INTEGER");
    addColumn(sql, "devices", "wake_due", "INTEGER");
  },
  (sql) => addColumn(sql, "devices", "kind", "TEXT NOT NULL DEFAULT 'full'"),
  (sql) => {
    addColumn(sql, "files", "content_version", "INTEGER");
    sql.run(`UPDATE files SET content_version = COALESCE(
			(SELECT MAX(fc.version) FROM file_chunks fc WHERE fc.file_id = files.file_id AND fc.version <= files.version),
			files.version) WHERE content_version IS NULL`);
  },
  `UPDATE files SET content_version = version WHERE kind = 'blob' AND size = 0 AND content_version IS NOT version`,
  (sql) => {
    addColumn(sql, "invites", "folders", "TEXT");
    addColumn(sql, "devices", "folders", "TEXT");
  },
  (sql) => {
    sql.run(`CREATE TABLE IF NOT EXISTS blob_versions (
			file_id TEXT NOT NULL, version INTEGER NOT NULL, hash TEXT NOT NULL, size INTEGER NOT NULL, mtime INTEGER NOT NULL,
			created INTEGER NOT NULL, replaced INTEGER, by_person TEXT, PRIMARY KEY (file_id, version)
		)`);
    sql.run("CREATE INDEX IF NOT EXISTS blob_versions_replaced ON blob_versions (replaced) WHERE replaced IS NOT NULL");
    sql.run("CREATE TABLE IF NOT EXISTS gc_pending (hash TEXT PRIMARY KEY)");
    addColumn(sql, "chunks", "unused_since", "INTEGER");
    addColumn(sql, "chunks", "offered", "INTEGER");
    const now = Date.now();
    sql.run(`INSERT OR IGNORE INTO blob_versions (file_id, version, hash, size, mtime, created, replaced)
			SELECT file_id, COALESCE(content_version, version), hash, size, mtime, 0, CASE WHEN deleted = 1 THEN ? END
			FROM files WHERE kind = 'blob'`, now);
    sql.run(`INSERT OR IGNORE INTO blob_versions (file_id, version, hash, size, mtime, created, replaced)
			SELECT DISTINCT fc.file_id, fc.version, '', 0, 0, 0, ? FROM file_chunks fc`, now);
  },
  `
	CREATE TABLE IF NOT EXISTS note_layouts (file_id TEXT PRIMARY KEY, layout INTEGER NOT NULL, keys TEXT NOT NULL, next INTEGER NOT NULL);
	CREATE TABLE IF NOT EXISTS seg_facts (
		seg_key TEXT PRIMARY KEY, file_id TEXT NOT NULL, start_state TEXT NOT NULL, end_state TEXT NOT NULL, facts TEXT NOT NULL
	);
	CREATE INDEX IF NOT EXISTS seg_facts_file ON seg_facts (file_id)
	`,
  (sql) => addColumn(sql, "invites", "created", "INTEGER"),
  (sql) => {
    addColumn(sql, "files", "history_from", "INTEGER");
    sql.run(`CREATE TABLE IF NOT EXISTS note_versions (
			file_id TEXT NOT NULL, n INTEGER NOT NULL, created INTEGER NOT NULL, size INTEGER NOT NULL, by_person TEXT,
			parts INTEGER NOT NULL, PRIMARY KEY (file_id, n)
		)`);
    sql.run("CREATE INDEX IF NOT EXISTS note_versions_created ON note_versions (created)");
    sql.run("CREATE TABLE IF NOT EXISTS note_version_next (file_id TEXT PRIMARY KEY, next INTEGER NOT NULL)");
    sql.run("CREATE TABLE IF NOT EXISTS note_sources (file_id TEXT PRIMARY KEY, source TEXT NOT NULL, at INTEGER NOT NULL)");
    sql.run(`CREATE TABLE IF NOT EXISTS note_version_parts (
			file_id TEXT NOT NULL, n INTEGER NOT NULL, part INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY (file_id, n, part)
		)`);
  },
  (sql) => {
    sql.run(`CREATE TABLE IF NOT EXISTS notices (
			id INTEGER PRIMARY KEY AUTOINCREMENT, person_id TEXT NOT NULL, kind TEXT NOT NULL, device_id TEXT NOT NULL,
			device_name TEXT NOT NULL, at INTEGER NOT NULL
		)`);
    sql.run("CREATE INDEX IF NOT EXISTS notices_person ON notices (person_id, id)");
    addColumn(sql, "devices", "notice_seen", "INTEGER NOT NULL DEFAULT 0");
    addColumn(sql, "devices", "revoked_by", "TEXT");
    addColumn(sql, "devices", "revoked_at", "INTEGER");
  },
  (sql) => {
    sql.run("DROP INDEX IF EXISTS files_live_path");
    sql.run("CREATE INDEX IF NOT EXISTS files_live_path_key ON files (path_key) WHERE deleted = 0");
    addColumn(sql, "files", "log_due", "INTEGER");
    sql.run("CREATE TABLE IF NOT EXISTS meter (hour INTEGER PRIMARY KEY, requests INTEGER NOT NULL, messages INTEGER NOT NULL, writes INTEGER NOT NULL)");
  },
  (sql) => {
    sql.run("CREATE TABLE IF NOT EXISTS widget_cmds (device_id TEXT NOT NULL, cmd_id TEXT NOT NULL, result TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (device_id, cmd_id))");
    sql.run("CREATE INDEX IF NOT EXISTS widget_cmds_at ON widget_cmds (at)");
    sql.run(`CREATE TABLE IF NOT EXISTS sub_deps (
			device_id TEXT NOT NULL, sub_id TEXT NOT NULL, file_id TEXT NOT NULL, dep_id TEXT NOT NULL,
			PRIMARY KEY (device_id, sub_id, file_id, dep_id)
		)`);
    sql.run("CREATE INDEX IF NOT EXISTS sub_deps_dep ON sub_deps (dep_id)");
    sql.run(`CREATE TABLE IF NOT EXISTS reminder_status (
			device_id TEXT PRIMARY KEY, person_id TEXT NOT NULL, on_ INTEGER NOT NULL, planned_until INTEGER, at INTEGER NOT NULL
		)`);
  },
  (sql) => {
    sql.run(`CREATE TABLE IF NOT EXISTS path_settings (
			owner TEXT NOT NULL, kind TEXT NOT NULL, target TEXT NOT NULL, target_key TEXT NOT NULL, level TEXT NOT NULL,
			scope TEXT NOT NULL DEFAULT '', moving INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (owner, kind, target_key, scope)
		)`);
  },
  (sql) => {
    addColumn(sql, "sub_items", "ver", "INTEGER NOT NULL DEFAULT 0");
    addColumn(sql, "subscriptions", "floor", "INTEGER NOT NULL DEFAULT 0");
    sql.run("UPDATE subscriptions SET floor = version");
    sql.run(`CREATE TABLE IF NOT EXISTS sub_removed (
			device_id TEXT NOT NULL, sub_id TEXT NOT NULL, file_id TEXT NOT NULL, ver INTEGER NOT NULL,
			PRIMARY KEY (device_id, sub_id, file_id)
		)`);
  },
  (sql) => {
    addColumn(sql, "subscriptions", "stamped", "INTEGER NOT NULL DEFAULT 0");
    sql.run("UPDATE subscriptions SET stamped = version, floor = MAX(floor, version)");
  },
  (sql) => {
    addColumn(sql, "invites", "vault_name", "TEXT");
    addColumn(sql, "notices", "by_person", "TEXT");
    addColumn(sql, "devices", "last_seen", "INTEGER");
  },
  (sql) => {
    addColumn(sql, "people", "color", "TEXT");
    addColumn(sql, "devices", "build", "TEXT");
  },
  (sql) => {
    addColumn(sql, "invites", "used_by", "TEXT");
  },
  (sql) => {
    addColumn(sql, "files", "base_facts", "TEXT");
    addColumn(sql, "files", "base_hash", "TEXT");
    addColumn(sql, "subscriptions", "skipped", "TEXT");
  },
  `
	DELETE FROM sub_items WHERE device_id IN (SELECT device_id FROM devices WHERE kind = 'widget');
	DELETE FROM sub_deps WHERE device_id IN (SELECT device_id FROM devices WHERE kind = 'widget');
	DELETE FROM sub_removed WHERE device_id IN (SELECT device_id FROM devices WHERE kind = 'widget');
	DELETE FROM subscriptions WHERE device_id IN (SELECT device_id FROM devices WHERE kind = 'widget');
	UPDATE devices SET wake_due = 0 WHERE kind = 'widget' AND revoked = 0 AND push_token IS NOT NULL
	`,
  `
	CREATE TABLE IF NOT EXISTS retired_segments (seg_key TEXT PRIMARY KEY, file_id TEXT NOT NULL, retired INTEGER NOT NULL, readers TEXT NOT NULL);
	CREATE INDEX IF NOT EXISTS retired_segments_at ON retired_segments (retired)
	`,
  (sql) => {
    addColumn(sql, "files", "hold_ms", "INTEGER");
    addColumn(sql, "people", "note_hold", "INTEGER");
  },
  undefined,
  undefined,
  (sql) => {
    addColumn(sql, "devices", "step_up_key", "TEXT");
    addColumn(sql, "devices", "step_up_at", "INTEGER");
    addColumn(sql, "notices", "link", "TEXT");
  }
];
function addColumn(sql, table, column, type) {
  const has = sql.all(`PRAGMA table_info(${table})`).some((c) => c.name === column);
  if (!has)
    sql.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
}
function migrate(sql) {
  sql.run("CREATE TABLE IF NOT EXISTS _migrations (n INTEGER PRIMARY KEY)");
  const done = new Set(sql.all("SELECT n FROM _migrations").map((r) => r.n));
  MIGRATIONS.forEach((script, n) => {
    if (script === undefined || done.has(n))
      return;
    sql.tx(() => {
      if (typeof script === "function")
        script(sql);
      else
        for (const statement of script.split(";").map((s) => s.trim()).filter(Boolean))
          sql.run(statement);
      sql.run("INSERT INTO _migrations (n) VALUES (?)", n);
    });
  });
}

// src/core/meter.ts
var HOUR = 3600000;
var FLUSH_MS = 60000;
var KEEP_HOURS = 24 * 14;

class Meter {
  sql;
  now;
  hour = -1;
  counts = { requests: 0, messages: 0, writes: 0 };
  flushedAt = 0;
  constructor(sql, now) {
    this.sql = sql;
    this.now = now;
  }
  request() {
    this.roll();
    this.counts.requests++;
    this.maybeFlush();
  }
  message() {
    this.roll();
    this.counts.messages++;
    this.maybeFlush();
  }
  write(rows = 1) {
    this.counts.writes += rows;
  }
  counted(sql) {
    return {
      all: (q, ...p) => sql.all(q, ...p),
      run: (q, ...p) => {
        const rows = sql.run(q, ...p);
        this.write(typeof rows === "number" ? rows : 1);
        return rows;
      },
      tx: (fn) => sql.tx(fn)
    };
  }
  report(hours = 48) {
    this.roll();
    const since = Math.floor(this.now() / HOUR) * HOUR - (hours - 1) * HOUR;
    const rows = this.sql.all("SELECT hour, requests, messages, writes FROM meter WHERE hour >= ? ORDER BY hour DESC", since);
    const byHour = new Map(rows.map((r) => [r.hour, { ...r }]));
    const cur = byHour.get(this.hour) ?? { hour: this.hour, requests: 0, messages: 0, writes: 0 };
    cur.requests += this.counts.requests;
    cur.messages += this.counts.messages;
    cur.writes += this.counts.writes;
    byHour.set(this.hour, cur);
    return [...byHour.values()].sort((a, b) => b.hour - a.hour).map((r) => ({ ...r, billable: Math.ceil(r.requests + r.messages / 20) }));
  }
  flush() {
    const { requests, messages, writes } = this.counts;
    if (this.hour < 0 || !requests && !messages && !writes)
      return;
    this.counts = { requests: 0, messages: 0, writes: 0 };
    this.flushedAt = this.now();
    this.sql.run(`INSERT INTO meter (hour, requests, messages, writes) VALUES (?, ?, ?, ?)
			 ON CONFLICT (hour) DO UPDATE SET requests = requests + excluded.requests, messages = messages + excluded.messages,
			 writes = writes + excluded.writes`, this.hour, requests, messages, writes + 1);
  }
  roll() {
    const hour = Math.floor(this.now() / HOUR) * HOUR;
    if (hour === this.hour)
      return;
    this.flush();
    if (this.hour >= 0)
      this.sql.run("DELETE FROM meter WHERE hour < ?", hour - KEEP_HOURS * HOUR);
    this.hour = hour;
  }
  maybeFlush() {
    if (this.now() - this.flushedAt >= FLUSH_MS)
      this.flush();
  }
}

// src/core/vault.ts
var JOIN_FOLDERS_MS = 60000;
var UTF8 = new TextEncoder;
var OXIDIAN_CODE_FILES = ["main.js", "manifest.json", "styles.css"];
var VERSION_KEEP_MS = 30 * 86400000;
var CHUNK_GRACE_MS = 86400000;
var GC_EVERY_MS = 86400000;
var GC_RETRY_MS = 60000;
var BASES_PER_READ = 20;
var WAKE_GAP_MS = 7500;
var COMMAND_KEEP_MS = 7 * 86400000;
var FIND_PAGE = 200;
var FIND_CHUNK = 250;
var FIND_UNFOLDED = { ascii: "*[İK]*", other: "*[^ -~]*" };
function findCursor(after) {
  let parsed;
  try {
    parsed = JSON.parse(after);
  } catch {
    throw new SyncError("bad-request");
  }
  if (!Array.isArray(parsed) || parsed.length !== 2 || typeof parsed[0] !== "string" || typeof parsed[1] !== "string")
    throw new SyncError("bad-request");
  return { key: parsed[0], fileId: parsed[1] };
}
function isPrivateRow(row) {
  if (!row.facts)
    return false;
  try {
    const facts = JSON.parse(row.facts);
    return !!facts.properties && isPrivate(facts.properties);
  } catch {
    return false;
  }
}

class VaultCore {
  options;
  people;
  files;
  notes;
  segments;
  history;
  sharing;
  subs;
  factsReread;
  configDir;
  now;
  meter;
  sql;
  constructor(raw, options) {
    this.options = options;
    migrate(raw);
    const now = options.now ?? Date.now;
    this.now = now;
    this.meter = new Meter(raw, now);
    const sql = this.meter.counted(raw);
    this.sql = sql;
    this.configDir = options.configDir ?? ".obsidian";
    this.people = new People(sql, now);
    this.files = new Files(sql, this.configDir, now);
    this.notes = new NoteHost(sql);
    this.segments = new NoteSegments(sql, this.notes, now, (fileId) => this.readersNow(fileId));
    this.history = new NoteHistory(sql, now);
    this.sharing = new Sharing(sql, this.files, this.people, this.configDir, now);
    this.files.sharing = this.sharing;
    this.subs = new Subscriptions(sql, {
      level: (person, row) => {
        const reader = this.people.readerFor(person);
        return reader ? this.sharing.level(reader, row) : "hidden";
      },
      text: (fileId) => this.segments.text(fileId),
      now,
      path: (person, row) => {
        const reader = this.people.readerFor(person);
        return reader ? this.files.shownPath(reader, row) : row.path;
      },
      linked: (person, row, properties, locationProps) => {
        const names = locationNames(locationProps);
        if (!linkTarget(locationIn(properties, names)?.value))
          return { place: null, via: [] };
        const reader = this.people.readerFor(person);
        if (!reader)
          return { place: null, via: [] };
        return linkedLocation(properties, row.path, { find: (target, from) => this.linkedNote(reader, target, from, names) }, names);
      }
    });
    this.files.onLog = (fileId) => this.subs.touched(fileId);
    this.factsReread = new FactsReread(sql, (fileId) => this.rereadFacts(fileId));
  }
  tick() {
    if (this.sharing.tick() > 0) {
      this.enforceOpen();
      this.announceHead();
    }
    if (this.factsReread.step() > 0) {
      this.enforceOpen();
      this.announceHead();
    }
    if (this.logDueNotes() > 0)
      this.announceHead();
    this.subs.tick();
    this.deliverSubs();
    this.sendDueWakes();
    this.forgetOldCommands();
  }
  forgetOldCommands() {
    const cutoff = this.now() - COMMAND_KEEP_MS;
    const oldest = this.sql.all("SELECT MIN(at) AS t FROM widget_cmds")[0]?.t ?? null;
    if (oldest !== null && oldest < cutoff)
      this.sql.run("DELETE FROM widget_cmds WHERE at < ?", cutoff);
  }
  nextDue() {
    const wake = this.sql.all("SELECT MIN(wake_due) AS t FROM devices WHERE wake_due IS NOT NULL")[0]?.t ?? null;
    const logDue = this.sql.all("SELECT MIN(log_due) AS t FROM files WHERE log_due IS NOT NULL")[0]?.t ?? null;
    const reread = this.factsReread.pending() ? this.now() : null;
    const due = [this.sharing.nextDue(), this.subs.nextDue(), wake, this.gcAt(), logDue, reread].filter((t) => t !== null);
    return due.length ? Math.min(...due) : null;
  }
  versions(p, fileId) {
    return this.files.versions(this.people.authorize(p), fileId);
  }
  noteVersions(p, fileId) {
    const reader = this.people.authorize(p);
    const row = this.ownNote(reader, fileId, true);
    return { path: row.deleted ? row.path : this.files.shownPath(reader, row), versions: this.history.list(fileId) };
  }
  noteVersion(p, fileId, n) {
    this.ownNote(this.people.authorize(p), fileId, true);
    const text = this.history.text(fileId, n);
    if (text === null)
      throw new SyncError("not-found");
    return { text };
  }
  restoreNote(p, fileId, n) {
    const reader = this.people.authorize(p);
    this.ownNote(reader, fileId);
    const old = this.history.text(fileId, n);
    if (old === null)
      throw new SyncError("not-found");
    const keys = this.segments.layout(fileId).keys;
    const docs = keys.map((k) => {
      const d = new Doc;
      applyUpdate(d, this.notes.state(k, encodeStateVector(new Doc)).update);
      return d;
    });
    try {
      const texts = docs.map((d) => textOf(d));
      const now = joinTexts(texts);
      if (now === old)
        return { kept: null };
      const updates = new Map;
      docs.forEach((d, i) => d.on("update", (u) => updates.set(keys[i], u)));
      setSegmentsText(texts, old, "restore");
      try {
        this.applyNoteUpdates(reader, fileId, [...updates], null, null);
      } catch (e) {
        if (!(e instanceof SyncError && e.code === "too-large"))
          throw e;
        this.rewriteNote(reader, fileId, old);
      }
      return { kept: this.history.keep(fileId, now, null) };
    } finally {
      docs.forEach((d) => d.destroy());
    }
  }
  rewriteNote(reader, fileId, text) {
    const row = getFile(this.sql, fileId);
    const layout = this.sql.tx(() => {
      const r = this.segments.rewrite(fileId, text, row.path, !!row.private);
      this.noteFactsChanged(reader.person, row, r.facts);
      this.files.log(fileId, "note", row.path);
      return r.layout;
    });
    this.announceLayout(fileId, layout);
    this.announceHead();
  }
  ownNote(reader, fileId, deleted = false) {
    const row = getFile(this.sql, fileId);
    if (!row || row.kind !== "note" || row.deleted && !deleted)
      throw new SyncError("not-found");
    if (!row.deleted && this.sharing.level(reader, row) === "hidden")
      throw new SyncError("not-found");
    if (row.owner !== reader.person)
      throw new SyncError("forbidden");
    return row;
  }
  deletedFiles(p) {
    return this.files.deletedFiles(this.people.authorize(p));
  }
  gcAt() {
    if (!this.people.isSetUp() || !this.vaultId())
      return null;
    const meta = (key) => this.sql.all("SELECT value FROM meta WHERE key = ?", key)[0]?.value;
    let at = meta("gc_at");
    if (!at) {
      at = String(this.now() + GC_EVERY_MS);
      this.sql.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('gc_at', ?)", at);
    }
    const retry = meta("gc_retry_at");
    const pending = this.sql.all("SELECT COUNT(*) AS n FROM gc_pending")[0].n > 0;
    return pending && retry ? Math.min(Number(at), Number(retry)) : Number(at);
  }
  gcDue() {
    const at = this.gcAt();
    return at !== null && at <= this.now();
  }
  collectGarbage() {
    const meta = (key) => this.sql.all("SELECT value FROM meta WHERE key = ?", key)[0]?.value;
    if (Number(meta("gc_at") ?? 0) <= this.now())
      this.sql.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('gc_at', ?)", String(this.now() + GC_EVERY_MS));
    this.sql.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('gc_retry_at', ?)", String(this.now() + GC_RETRY_MS));
    this.history.collect(VERSION_KEEP_MS);
    this.segments.collectRetired(this.now() - VERSION_KEEP_MS);
    return this.files.collect(VERSION_KEEP_MS, CHUNK_GRACE_MS);
  }
  chunksDeleted(hashes) {
    this.files.chunksDeleted(hashes);
  }
  vaultKnown = false;
  rememberVault(vault) {
    if (this.vaultKnown)
      return;
    this.sql.run("INSERT OR IGNORE INTO meta (key, value) VALUES ('vault', ?)", vault);
    this.vaultKnown = true;
  }
  vaultId() {
    return this.sql.all("SELECT value FROM meta WHERE key = 'vault'")[0]?.value ?? null;
  }
  subscribe(p, spec) {
    return this.subs.register(this.people.authorize(p), p.device, spec);
  }
  subscription(p, subId, cursor, since) {
    return this.subs.answer(this.people.authorize(p), p.device, subId, cursor || undefined, since);
  }
  unsubscribe(p, subId) {
    this.people.authorize(p);
    this.subs.unregister(p.device, subId);
  }
  basesRead = false;
  basesFailed = new Set;
  basesToRead() {
    if (this.basesRead)
      return [];
    const due = this.files.basesToRead(BASES_PER_READ, this.basesFailed);
    if (!due.length)
      this.basesRead = true;
    return due;
  }
  setBaseFacts(read) {
    for (const r of read) {
      const key = `${r.fileId}:${r.hash}`;
      if (r.facts === null) {
        this.basesFailed.add(key);
        continue;
      }
      try {
        if (this.files.storeBaseFacts(r.fileId, r.hash, r.facts))
          this.subs.touched(r.fileId);
      } catch (e) {
        console.error(`[oxidian-server] storing the facts of base ${r.fileId} failed`, e);
        this.basesFailed.add(key);
      }
    }
  }
  setPushToken(p, token) {
    this.people.authorize(p);
    this.sql.run("UPDATE devices SET push_token = ? WHERE device_id = ?", token, p.device);
  }
  deliverSubs() {
    const woken = new Set;
    for (const { device, change } of this.subs.drain()) {
      const msg = JSON.stringify({ t: "sub", ...change });
      let sent = false;
      for (const c of this.options.conns()) {
        if (c.principal.device !== device)
          continue;
        c.send(msg);
        if (!this.people.limited(device))
          sent = true;
      }
      if (sent || woken.has(device) || !this.options.push)
        continue;
      woken.add(device);
      this.wake(device);
    }
  }
  wake(device) {
    const d = this.sql.all("SELECT push_token AS t, last_wake AS last, wake_due AS due FROM devices WHERE device_id = ? AND revoked = 0", device)[0];
    if (!d?.t || !this.options.push)
      return;
    const now = this.now();
    if (d.last === null || now - d.last >= WAKE_GAP_MS) {
      this.sql.run("UPDATE devices SET last_wake = ?, wake_due = NULL WHERE device_id = ?", now, device);
      this.options.push(device, d.t);
    } else if (d.due === null) {
      this.sql.run("UPDATE devices SET wake_due = ? WHERE device_id = ?", d.last + WAKE_GAP_MS, device);
    }
  }
  sendDueWakes() {
    const now = this.now();
    for (const { device_id } of this.sql.all("SELECT device_id FROM devices WHERE wake_due IS NOT NULL AND wake_due <= ?", now)) {
      this.sql.run("UPDATE devices SET wake_due = NULL WHERE device_id = ?", device_id);
      this.wake(device_id);
    }
  }
  setup(personName, deviceName, publicKey, vault) {
    if (vault)
      this.rememberVault(vault);
    return this.people.setup(personName, deviceName, publicKey);
  }
  claim(code, personName, deviceName, publicKey, vault, recoveryHash, phone) {
    if (vault)
      this.rememberVault(vault);
    const again = this.people.claimedBefore(code, publicKey, recoveryHash, phone === true);
    if (again)
      return again;
    const joined = this.sql.tx(() => {
      const j = this.people.claim(code, personName, deviceName, publicKey, recoveryHash, phone === true);
      this.sharing.addPerson(j.personId);
      return j;
    });
    const notice = this.people.lastNotice(joined.personId);
    if (notice && notice.deviceId === joined.deviceId) {
      const msg = JSON.stringify({ t: "notice", notice });
      for (const c of this.fullConns())
        if (c.principal.person === joined.personId && c.principal.device !== joined.deviceId)
          c.send(msg);
    }
    return joined;
  }
  rules(p) {
    return this.sharing.listRules(this.people.authorize(p).person);
  }
  setRules(p, rules) {
    const reader = this.people.authorize(p);
    this.sharing.setRules(reader.person, rules);
    this.enforceOpen();
    this.announceHead();
  }
  pathSettings(p) {
    return this.sharing.pathSettings(this.people.authorize(p).person);
  }
  setPathSetting(p, kind, target, level) {
    const reader = this.people.authorize(p);
    this.sharing.setPathSetting(reader.person, kind, target, level);
    this.enforceOpen();
    this.announceHead();
  }
  noteHeads(p, fileIds) {
    const reader = this.people.authorize(p);
    const heads = [];
    for (const fileId of fileIds) {
      const seen = this.visibleNote(reader, fileId);
      if (seen)
        heads.push({ fileId, version: seen.row.version, head: frontmatterBlock(this.segments.text(fileId)) });
    }
    return heads;
  }
  noteTexts(p, fileIds) {
    return this.noteTextsFor(this.people.authorize(p), fileIds);
  }
  noteTextsFor(reader, fileIds) {
    const answer = { notes: [], missing: [], large: [], later: [] };
    const ids = [...new Set(fileIds)];
    let bytes = 0;
    for (const [i, fileId] of ids.entries()) {
      const seen = this.visibleNote(reader, fileId);
      if (!seen) {
        answer.missing.push(fileId);
        continue;
      }
      const text = this.segments.textUpTo(fileId, LIMITS.noteTextsNoteMax);
      const utf8 = text === null ? null : UTF8.encode(text);
      if (!utf8 || utf8.length > LIMITS.noteTextsNoteMax) {
        answer.large.push(fileId);
        continue;
      }
      if (bytes + utf8.length > LIMITS.noteTextsBytes) {
        answer.later = ids.slice(i);
        break;
      }
      bytes += utf8.length;
      answer.notes.push({ fileId, version: seen.row.version, utf8: toBase64(utf8) });
    }
    return answer;
  }
  sharingTree(p) {
    const reader = this.people.authorize(p);
    const rows = this.sql.all(`SELECT * FROM files f WHERE f.deleted = 0 AND f.scope = 'vault' AND (f.owner = ?
			 OR EXISTS (SELECT 1 FROM access a WHERE a.file_id = f.file_id AND a.person_id = ? AND a.level != 'hidden'))
			 ORDER BY f.path`, reader.person, reader.person);
    const access = new Map;
    for (const a of this.sql.all(`SELECT a.* FROM access a JOIN files f ON f.file_id = a.file_id JOIN people pe ON pe.person_id = a.person_id
			 WHERE f.owner = ? AND f.deleted = 0 AND pe.removed = 0`, reader.person)) {
      const list = access.get(a.file_id) ?? [];
      list.push({ person: a.person_id, level: a.level, pending: a.pending, loosenAt: a.loosen_at, held: !!a.held });
      access.set(a.file_id, list);
    }
    const entries = [];
    for (const row of rows) {
      const level = this.sharing.level(reader, row);
      if (level === "hidden")
        continue;
      const entry = { fileId: row.file_id, path: this.files.shownPath(reader, row), owner: row.owner, level };
      if (row.owner === reader.person) {
        entry.mine = {
          access: access.get(row.file_id) ?? [],
          property: isPrivateRow(row),
          settings: this.sharing.settingsCovering(row),
          rules: this.sharing.rulesMatching(row),
          waiting: !!row.wait_device
        };
      }
      entries.push(entry);
    }
    return { now: this.now(), entries, settings: this.sharing.pathSettings(reader.person) };
  }
  heldFiles(p) {
    return this.sharing.heldFiles(this.people.authorize(p).person);
  }
  release(p, fileId) {
    this.sharing.release(fileId, this.people.authorize(p).person);
    this.announceHead();
  }
  removal(deviceId) {
    return this.people.removal(deviceId);
  }
  deviceKey(deviceId) {
    const d = this.people.device(deviceId);
    return d && !d.revoked ? { publicKey: d.public_key, personId: d.person_id } : null;
  }
  signedIn(deviceId, build = null) {
    this.people.seen(deviceId, build);
  }
  setColor(p, color) {
    this.people.setColor(this.people.authorize(p).person, color);
  }
  noteHold(p) {
    const person = this.people.authorize(p).person;
    return this.sql.all("SELECT note_hold AS h FROM people WHERE person_id = ?", person)[0]?.h ?? LIMITS.holdMs;
  }
  setNoteHold(p, ms) {
    const person = this.people.authorize(p).person;
    if (!LIMITS.noteHoldChoices.includes(ms))
      throw new SyncError("bad-request");
    this.sql.run("UPDATE people SET note_hold = ? WHERE person_id = ?", ms, person);
  }
  fileBuilds(p, fileId, min, companion) {
    const reader = this.people.authorize(p);
    const row = getFile(this.sql, fileId);
    if (!row || row.deleted || this.sharing.level(reader, row) === "hidden")
      throw new SyncError("not-found");
    return this.people.builds(this.sharing.readers(row), min, companion);
  }
  requireFull(p) {
    this.people.authorize(p);
    if (this.people.limited(p.device))
      throw new SyncError("forbidden");
  }
  widgetCommand(p, cmd) {
    const reader = this.people.authorize(p);
    if (cmd.id) {
      const done = this.sql.all("SELECT result FROM widget_cmds WHERE device_id = ? AND cmd_id = ?", p.device, cmd.id)[0];
      if (done)
        return JSON.parse(done.result);
    }
    const result = this.runWidgetCommand(p, reader, cmd);
    if (cmd.id)
      this.sql.run("INSERT OR REPLACE INTO widget_cmds (device_id, cmd_id, result, at) VALUES (?, ?, ?, ?)", p.device, cmd.id, JSON.stringify(result), this.now());
    return result;
  }
  runWidgetCommand(p, reader, cmd) {
    if (cmd.t === "add-note")
      return this.addNote(p, reader, cmd);
    if (cmd.t === "ink")
      return this.ink(p, reader, cmd);
    if (this.readable(reader, cmd.fileId) !== "edit")
      throw new SyncError("forbidden");
    if (cmd.t === "delete-note") {
      const row = getFile(this.sql, cmd.fileId);
      const [result] = this.commit(p, [{ op: "delete", fileId: row.file_id, base: row.version }]);
      if (!result.ok)
        throw new SyncError(result.code);
      return { fileId: cmd.fileId };
    }
    if (cmd.t === "set-properties") {
      this.setProperties(p, reader, cmd);
      return { fileId: cmd.fileId };
    }
    this.editSegments(p, reader, cmd.fileId, (texts, whole) => {
      const edit = cmd.t === "toggle-task" ? toggleTask(whole, cmd.n, cmd.done, cmd.expect) : addTask(whole, cmd.text);
      if (edit === "not-found" || edit === "conflict")
        throw new SyncError(edit);
      if (edit)
        applyChange(texts, edit.at, edit.at + edit.remove, edit.insert, "widget");
    });
    return { fileId: cmd.fileId };
  }
  editSegments(p, reader, fileId, change, only) {
    const keys = this.segments.layout(fileId).keys;
    const used = only === undefined ? keys : keys.slice(only, only + 1);
    const docs = used.map((k) => {
      const d = new Doc;
      applyUpdate(d, this.notes.state(k, encodeStateVector(new Doc)).update);
      return d;
    });
    try {
      const texts = docs.map((d) => textOf(d));
      const updates = new Map;
      docs.forEach((d, i) => d.on("update", (u) => updates.set(used[i], u)));
      change(texts, joinTexts(texts));
      if (updates.size)
        this.applyNoteUpdates(reader, fileId, [...updates], null, `widget:${p.device}`);
    } finally {
      docs.forEach((d) => d.destroy());
    }
  }
  setProperties(p, reader, cmd) {
    const row = getFile(this.sql, cmd.fileId);
    this.editSegments(p, reader, cmd.fileId, ([first]) => {
      const text = first.toString();
      const read = readFacts(row.path, text);
      if (!read.ok)
        throw new SyncError("bad-request");
      if (cmd.expect) {
        const now = read.value.properties;
        const differs = {};
        for (const name of Object.keys(cmd.set ?? {})) {
          const seen = propIn(cmd.expect, name);
          if (!seen)
            continue;
          const current = propIn(now, name)?.value ?? null;
          if (JSON.stringify(current) !== JSON.stringify(seen.value ?? null))
            differs[name] = current;
        }
        if (Object.keys(differs).length)
          throw new SyncError("changed", undefined, differs);
      }
      const edits = editProperties(text, cmd);
      if (edits === "unreadable")
        throw new SyncError("bad-request");
      first.doc.transact(() => {
        for (const e of edits) {
          if (e.remove)
            first.delete(e.at, e.remove);
          if (e.insert)
            first.insert(e.at, e.insert);
        }
      }, "widget");
    }, 0);
  }
  pathTaken(reader, path) {
    if (!path)
      return false;
    return this.sql.all("SELECT * FROM files WHERE path_key = ? AND deleted = 0", pathKey(path, "vault", reader.person)).some((row) => this.sharing.level(reader, row) !== "hidden");
  }
  addNote(p, reader, cmd) {
    const properties = { ...cmd.properties ?? {} };
    let name = cmd.name;
    if (name === undefined) {
      const when = parseWhen(propIn(properties, PROP.start)?.value) ?? { day: new Date(this.now()).toISOString().slice(0, 10), minutes: null };
      const named = nameForEvent(cmd.title ?? "", when.day, when.minutes, (n) => this.pathTaken(reader, widgetNotePath(cmd.folder, n)));
      name = named.name;
      if (named.title !== null)
        properties[propIn(properties, PROP.title)?.key ?? PROP.title] = named.title;
    }
    const path = widgetNotePath(cmd.folder, name);
    if (!path)
      throw new SyncError("bad-request");
    const doc = new Doc;
    textOf(doc).insert(0, noteText(properties, cmd.body ?? ""));
    const [result] = this.commit(p, [{ op: "note", path, update: toBase64(encodeStateAsUpdate(doc)), mtime: this.now() }]);
    doc.destroy();
    if (!result.ok)
      throw new SyncError(result.code);
    return { fileId: result.fileId, path };
  }
  ink(p, reader, cmd) {
    const strokes = cmd.add ?? [];
    if (!strokes.every((s) => isElement(s) && s.type === "stroke"))
      throw new SyncError("bad-request");
    const path = widgetInkPath(this.inkFolder(reader), cmd.day);
    if (!path)
      throw new SyncError("bad-request");
    if (!mayWritePath(reader, path, this.configDir))
      throw new SyncError("forbidden");
    const row = this.sql.all("SELECT * FROM files WHERE path_key = ? AND deleted = 0 AND kind = 'note'", pathKey(path, "vault", reader.person)).find((r) => this.sharing.level(reader, r) !== "hidden");
    const change = (ink) => removeStrokes(addStrokes(ink, strokes), cmd.remove ?? []);
    if (!row) {
      const empty = parseInkDay("");
      const ink = change({ ...empty, day: [empty.day[0], cmd.height ?? empty.day[1]] });
      if (!ink.strokes.length)
        return { fileId: null, path, deleted: false };
      const text = newInkNote(cmd.day, ink);
      if (!fitsInkLimit(text))
        throw new SyncError("too-large");
      const doc = new Doc;
      textOf(doc).insert(0, text);
      const [result] = this.commit(p, [{ op: "note", path, update: toBase64(encodeStateAsUpdate(doc)), mtime: this.now() }]);
      doc.destroy();
      if (!result.ok)
        throw new SyncError(result.code);
      return { fileId: result.fileId, path, deleted: false };
    }
    if (this.sharing.level(reader, row) !== "edit")
      throw new SyncError("forbidden");
    const before = this.segments.text(row.file_id);
    const ink = change(parseInkDay(before));
    if (isInkNoteDisposable(before, ink)) {
      const [result] = this.commit(p, [{ op: "delete", fileId: row.file_id, base: row.version }]);
      if (!result.ok)
        throw new SyncError(result.code);
      return { fileId: row.file_id, path, deleted: true };
    }
    const after = writeInkDay(before, ink);
    if (!fitsInkLimit(after))
      throw new SyncError("too-large");
    if (after !== before)
      this.editSegments(p, reader, row.file_id, (texts) => setSegmentsText(texts, after, "widget"));
    return { fileId: row.file_id, path, deleted: false };
  }
  inkFolder(reader) {
    const note = this.sql.all("SELECT * FROM files WHERE path_key = ? AND deleted = 0", pathKey(CALENDARS_NOTE, "vault", reader.person)).find((r) => this.sharing.level(reader, r) !== "hidden");
    const facts = note?.facts ? JSON.parse(note.facts) : null;
    return readCalendarSettings(facts?.properties ?? null).inkFolder;
  }
  linkedNote(reader, target, fromPath, names) {
    const wanted = target.replace(/^\/+/, "").replace(/\.md$/i, "").toLowerCase() + ".md";
    const folder = fromPath.includes("/") ? fromPath.slice(0, fromPath.lastIndexOf("/") + 1).toLowerCase() : "";
    const like = "%" + wanted.replace(/[\\%_]/g, (c) => "\\" + c);
    const readable = (r) => this.sharing.level(reader, r) !== "hidden";
    const named = this.sql.all("SELECT * FROM files WHERE deleted = 0 AND kind = 'note' AND lower(path) LIKE ? ESCAPE '\\'", like).filter((r) => {
      const path = r.path.toLowerCase();
      return (path === wanted || path.endsWith("/" + wanted)) && readable(r);
    }).sort((a, b) => {
      const score = (r) => {
        const path = r.path.toLowerCase();
        return path === wanted ? 0 : path === folder + wanted ? 1 : 2;
      };
      return score(a) - score(b) || a.path.length - b.path.length || a.path.localeCompare(b.path);
    });
    const note = (r) => {
      const facts = r.facts ? JSON.parse(r.facts) : null;
      return facts?.properties ? { fileId: r.file_id, path: r.path, properties: facts.properties } : null;
    };
    if (named.length)
      return note(named[0]);
    const alias = target.toLowerCase();
    for (const r of this.sql.all("SELECT * FROM files WHERE deleted = 0 AND kind = 'note' AND facts LIKE '%alias%'")) {
      const n = note(r);
      if (!n || !locationText(locationIn(n.properties, names)?.value))
        continue;
      if (aliasesOf(n.properties).some((a) => a.toLowerCase() === alias) && readable(r))
        return n;
    }
    return null;
  }
  findNotes(p, q, options = {}) {
    const reader = this.people.authorize(p);
    const asked = options.kinds ?? ["note"];
    if (!asked.length || asked.some((k) => k !== "note" && k !== "blob"))
      throw new SyncError("bad-request");
    const kinds = [...new Set(asked)];
    const wanted = q.trim().toLowerCase();
    const notes = [];
    let next = "";
    let read = options.after === undefined ? null : findCursor(options.after);
    for (;; ) {
      const rows = this.findChunk(kinds, read, options.id, wanted);
      for (const row of rows) {
        read = { key: row.sort_key, fileId: row.file_id };
        if (wanted && row.clashes < 2 && !row.path.toLowerCase().includes(wanted))
          continue;
        if (this.sharing.level(reader, row) === "hidden")
          continue;
        const path = row.clashes < 2 ? row.path : this.files.shownPath(reader, row);
        if (wanted && !path.toLowerCase().includes(wanted))
          continue;
        if (notes.length === FIND_PAGE)
          return { notes, more: true, next };
        notes.push({ fileId: row.file_id, path, basename: path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/i, "") });
        next = JSON.stringify([row.sort_key, row.file_id]);
      }
      if (rows.length < FIND_CHUNK)
        return { notes, more: false };
    }
  }
  findChunk(kinds, after, id, wanted) {
    const where = [`deleted = 0`, `kind IN (${kinds.map(() => "?").join(", ")})`];
    const params = [...kinds];
    if (after) {
      where.push("(lower(path) > ? OR (lower(path) = ? AND file_id > ?))");
      params.push(after.key, after.key, after.fileId);
    }
    if (id !== undefined) {
      where.push("file_id = ?");
      params.push(id);
    }
    if (wanted) {
      where.push(`(instr(lower(path), ?) > 0 OR path GLOB ?
				 OR EXISTS (SELECT 1 FROM files o WHERE o.path_key = files.path_key AND o.deleted = 0 AND o.file_id != files.file_id))`);
      params.push(wanted, /^[\x00-\x7f]*$/.test(wanted) ? FIND_UNFOLDED.ascii : FIND_UNFOLDED.other);
    }
    return this.sql.all(`SELECT lower(path) AS sort_key, file_id, path, path_key, scope, owner,
			 (SELECT COUNT(*) FROM files o WHERE o.path_key = files.path_key AND o.deleted = 0) AS clashes
			 FROM files WHERE ${where.join(" AND ")} ORDER BY lower(path), file_id LIMIT ?`, ...params, FIND_CHUNK);
  }
  device(p) {
    this.people.authorize(p);
    const d = this.people.device(p.device);
    const kind = this.people.limited(p.device) ? "widget" : "full";
    const personName = this.people.person(d.person_id)?.name ?? "";
    return { deviceId: d.device_id, personId: d.person_id, personName, name: d.name, kind, folders: kind === "widget" ? [] : null };
  }
  stepUpKey(p) {
    this.people.authorize(p);
    return this.people.stepUpKey(p.device);
  }
  setStepUpKey(p, publicKey) {
    const reader = this.people.authorize(p);
    if (!this.people.limited(p.device))
      throw new SyncError("forbidden");
    const told = this.sql.tx(() => {
      const stored = this.people.setStepUpKey(p.device, publicKey);
      if (!stored || !lateStepUpKey(this.people.device(p.device).created, this.now()))
        return false;
      this.people.notePhone(reader.person, p.device, { kind: "step-up-key" });
      return true;
    });
    if (told)
      this.announceNotice(reader.person, p.device);
  }
  unpair(p) {
    this.people.revokeDevice(this.people.authorize(p), p.device, p.device);
    this.subs.dropDevices({ device: p.device });
    this.kick((c) => c.principal.device === p.device);
  }
  reportReminders(p, on, plannedUntil) {
    this.people.authorize(p);
    this.sql.run("INSERT OR REPLACE INTO reminder_status (device_id, person_id, on_, planned_until, at) VALUES (?, ?, ?, ?, ?)", p.device, p.person, on ? 1 : 0, plannedUntil, this.now());
  }
  reminderStatus(p) {
    const reader = this.people.authorize(p);
    const rows = this.sql.all(`SELECT r.device_id, d.name, r.on_, r.planned_until, r.at FROM reminder_status r JOIN devices d ON d.device_id = r.device_id
			 WHERE r.person_id = ? AND d.revoked = 0 AND d.person_id = r.person_id ORDER BY r.at DESC`, reader.person);
    return { phones: rows.map((r) => ({ deviceId: r.device_id, name: r.name, on: !!r.on_, plannedUntil: r.planned_until, at: r.at })) };
  }
  requireAdmin(p) {
    if (!this.people.authorize(p).admin)
      throw new SyncError("forbidden");
  }
  usage(p, hours = 48) {
    this.requireAdmin(p);
    return this.meter.report(Math.min(Math.max(1, Math.floor(hours)), 24 * 14));
  }
  invitePreview(p) {
    if (!this.people.authorize(p).admin)
      throw new SyncError("forbidden");
    return this.sharing.previewNewcomer();
  }
  invite(p, kind, admin, folders, personId, vaultName, stepUp) {
    const reader = this.people.authorize(p);
    const phone = this.people.limited(p.device);
    const code = this.sql.tx(() => {
      if (phone) {
        const device = this.people.device(p.device);
        this.people.spendStepUp(p.device, checkPhoneInvite(kind, stepUp, device.step_up_at, storedFolders(device.folders), folders));
      }
      const made = this.people.invite(reader, kind, admin, personId, vaultName);
      if (phone && kind !== "widget")
        this.people.notePhone(reader.person, p.device, { kind: "phone-link", link: kind });
      return made;
    });
    if (phone && kind !== "widget")
      this.announceNotice(reader.person, p.device);
    return code;
  }
  announceNotice(personId, about) {
    const notice = this.people.lastNotice(personId);
    if (!notice)
      return;
    const msg = JSON.stringify({ t: "notice", notice });
    for (const c of this.fullConns()) {
      const device = c.principal.device;
      if (c.principal.person !== personId || device === about)
        continue;
      if (isPhoneNotice(notice.kind) && !this.people.showsPhoneNotices(device))
        continue;
      c.send(msg);
    }
  }
  openInvites(p) {
    return this.people.openInvites(this.people.authorize(p));
  }
  cancelInvite(p, code) {
    this.people.cancelInvite(this.people.authorize(p), code);
  }
  peekInvite(code) {
    return typeof code === "string" ? this.people.peek(code) : null;
  }
  joinPluginFile(code, name) {
    if (!this.peekInvite(code) || !OXIDIAN_CODE_FILES.includes(name))
      return null;
    const path = `${this.configDir}/plugins/${OXIDIAN_PLUGIN_ID}/${name}`;
    const row = this.sql.all("SELECT * FROM files WHERE path_key = ? AND deleted = 0", pathKey(path, "vault", ""))[0];
    if (!row || row.kind !== "blob")
      return null;
    return { chunks: chunksOf(this.sql, row.file_id, row.content_version ?? row.version), size: row.size };
  }
  joinFolders(code, nested, withFiles) {
    const info = this.peekInvite(code);
    const maker = info ? this.people.inviteMaker(code) : null;
    const makerReader = maker ? this.people.readerFor(maker) : null;
    if (!info || !makerReader)
      return null;
    if (info.kind === "device" && info.personId !== makerReader.person)
      throw new SyncError("forbidden");
    const now = this.now();
    for (const [key, kept] of this.joinFoldersKept)
      if (kept.until <= now)
        this.joinFoldersKept.delete(key);
    const tree = nested === true;
    const listFiles = withFiles === true;
    const keptKey = `${tree ? "tree" : "top"}${listFiles ? "+files" : ""} ${code}`;
    const kept = this.joinFoldersKept.get(keptKey);
    if (kept)
      return kept.answer;
    const seen = info.kind === "person" ? this.sharing.newcomerLevels().filter((x) => x.level !== "hidden" && !this.sharing.newFileHeld(x.row)).map((x) => x.row).filter((row) => this.sharing.level(makerReader, row) !== "hidden") : this.sql.all("SELECT * FROM files WHERE deleted = 0 AND (scope = 'vault' OR owner = ?)", makerReader.person).filter((row) => this.sharing.level(makerReader, row) !== "hidden");
    const answer = { folders: tree ? nestedFolders(seen) : topFolders(seen), ...listFiles ? joinFiles(seen) : {} };
    this.joinFoldersKept.set(keptKey, { answer, until: now + JOIN_FOLDERS_MS });
    return answer;
  }
  joinFoldersKept = new Map;
  setRecovery(p, hash) {
    if (!/^[0-9a-f]{64}$/.test(hash))
      throw new SyncError("bad-request");
    return this.people.setRecovery(this.people.authorize(p), hash);
  }
  recovery(p) {
    return this.people.recovery(this.people.authorize(p));
  }
  notices(p) {
    this.people.authorize(p);
    return this.people.notices(p.person, p.device);
  }
  seeNotices(p, id) {
    this.people.authorize(p);
    this.people.seeNotices(p.device, id);
  }
  cancelRecovery(p) {
    this.people.cancelRecovery(this.people.authorize(p));
  }
  listPeople(p) {
    const reader = this.people.authorize(p);
    const all = this.people.list();
    return reader.admin ? all : { people: all.people, devices: all.devices.filter((d) => d.personId === reader.person) };
  }
  revokeDevice(p, deviceId) {
    this.people.revokeDevice(this.people.authorize(p), deviceId, p.device);
    this.subs.dropDevices({ device: deviceId });
    this.kick((c) => c.principal.device === deviceId);
  }
  removePerson(p, personId) {
    const reader = this.people.authorize(p);
    this.sql.tx(() => {
      this.people.remove(reader, personId);
      this.subs.dropDevices({ person: personId });
      const rows = this.sql.all("SELECT * FROM files WHERE owner = ? AND deleted = 0", personId);
      for (const row of rows) {
        if (row.scope === "person") {
          this.sql.run("UPDATE files SET deleted = 1, version = version + 1 WHERE file_id = ?", row.file_id);
          this.sql.run("UPDATE blob_versions SET replaced = ? WHERE file_id = ? AND replaced IS NULL", this.now(), row.file_id);
          this.files.log(row.file_id, "delete", row.path, null, personId);
        } else {
          const chain = JSON.stringify([...handedFrom(row), personId]);
          this.sql.run("UPDATE files SET owner = ?, handed_from = ?, version = version + 1, history_from = ? WHERE file_id = ?", reader.person, chain, this.now(), row.file_id);
          this.history.dropFile(row.file_id);
          this.sql.run("DELETE FROM access WHERE file_id = ? AND person_id = ?", row.file_id, reader.person);
          this.files.log(row.file_id, row.kind === "note" ? "note" : "put", row.path, null, reader.person);
        }
      }
      this.sql.run("DELETE FROM access WHERE person_id = ?", personId);
      this.sharing.handOverRules(personId, reader.person);
      for (const row of rows)
        if (row.scope !== "person")
          this.sharing.recompute(row.file_id, null);
    });
    this.enforceOpen();
    this.kick((c) => c.principal.person === personId);
    this.announceHead();
  }
  missing(p, hashes) {
    this.people.authorize(p);
    return this.files.missing(hashes);
  }
  chunkPresent(p, hash, size) {
    this.people.authorize(p);
    this.files.chunkPresent(hash, size);
  }
  canReadChunk(p, hash) {
    return this.files.canReadChunk(this.people.authorize(p), hash);
  }
  commit(p, ops, facts = [], marker = null, markAfter = false, fromDevice = false) {
    const reader = this.people.authorize(p);
    const hold = marker === null && !fromDevice ? null : { device: p.device, mark: marker ?? 0, ahead: marker !== null && marker > this.appliedMark(p.device), markAfter };
    const deleting = new Map;
    for (const op of ops) {
      if (op.op !== "delete")
        continue;
      const row = getFile(this.sql, op.fileId);
      if (row?.kind === "note" && !row.deleted)
        deleting.set(op.fileId, this.segments.text(op.fileId));
    }
    const results = this.files.commit(reader, ops, { create: (fileId, updates, path) => this.segments.create(fileId, updates, path) }, facts, hold);
    for (const [i, r] of results.entries()) {
      const op = ops[i];
      if (r.ok && op.op === "delete") {
        const text = deleting.get(r.fileId);
        if (text)
          this.history.keep(r.fileId, text, reader.person);
        this.closeEverywhere(r.fileId, "deleted");
      }
    }
    if (ops.some((op) => op.op === "folder"))
      this.enforceOpen();
    if (results.some((r) => r.ok))
      this.announceHead();
    return results;
  }
  changes(p, since) {
    return this.files.changes(this.people.authorize(p), since);
  }
  snapshot(p) {
    return this.files.snapshot(this.people.authorize(p));
  }
  file(p, fileId) {
    return this.files.file(this.people.authorize(p), fileId);
  }
  presyncSnapshot(p, code) {
    return this.files.snapshot(presyncReader(this.people, p, code));
  }
  presyncNoteTexts(p, code, fileIds) {
    return this.noteTextsFor(presyncReader(this.people, p, code), fileIds);
  }
  presyncCanReadChunk(p, code, hash) {
    return this.files.canReadChunk(presyncReader(this.people, p, code), hash);
  }
  bundleChunks(p, hashes) {
    return readableChunkSizes(this.files, this.sql, this.people.authorize(p), hashes);
  }
  presyncBundleChunks(p, code, hashes) {
    return readableChunkSizes(this.files, this.sql, presyncReader(this.people, p, code), hashes);
  }
  noteState(p, key, sv) {
    const reader = this.people.authorize(p);
    const fileId = fileOfKey(key);
    this.readable(reader, fileId);
    if (!this.segments.layout(fileId).keys.includes(key))
      throw new SyncError("old-epoch");
    const state = this.notes.state(key, fromBase64(sv));
    return { update: toBase64(state.update), sv: toBase64(state.sv) };
  }
  noteUpdate(p, key, update) {
    const reader = this.people.authorize(p);
    this.applyNoteUpdate(reader, key, fromBase64(update), null, `${p.device}:sync`);
  }
  noteRetired(p, key, sv) {
    const reader = this.people.authorize(p);
    this.readable(reader, fileOfKey(key));
    const state = this.segments.retiredState(key, fromBase64(sv), reader.person);
    return { update: toBase64(state.update), sv: toBase64(state.sv) };
  }
  readersNow(fileId) {
    const row = getFile(this.sql, fileId);
    if (!row)
      return [];
    return this.sharing.readers(row).filter((person) => {
      const reader = this.people.readerFor(person);
      return !!reader && this.sharing.level(reader, row) !== "hidden";
    });
  }
  noteLayout(p, fileId) {
    this.readable(this.people.authorize(p), fileId);
    return this.segments.layout(fileId);
  }
  proposeLayout(p, fileId, base, replace, svs, updates) {
    const reader = this.people.authorize(p);
    if (this.readable(reader, fileId) !== "edit")
      throw new SyncError("forbidden");
    const row = getFile(this.sql, fileId);
    const result = this.sql.tx(() => {
      const r = this.segments.propose(fileId, base, replace, svs.map(fromBase64), updates.map(fromBase64), row.path, !!row.private);
      this.noteFactsChanged(reader.person, row, r.facts);
      this.files.log(fileId, "note", row.path);
      return r.layout;
    });
    this.announceLayout(fileId, result);
    this.announceHead();
    return result;
  }
  announceLayout(fileId, layout) {
    const row = getFile(this.sql, fileId);
    if (!row)
      return;
    const msg = JSON.stringify({ t: "layout", file: fileId, layout: layout.layout, keys: layout.keys });
    for (const c of this.fullConns())
      if (c.open.has(fileId) && this.levelOf(c, row) !== "hidden")
        c.send(msg);
  }
  noteFactsChanged(editor, row, facts) {
    if (facts.facts === row.facts)
      return;
    this.sql.run("UPDATE files SET facts = ? WHERE file_id = ?", facts.facts, row.file_id);
    const embedsBefore = embedsOf(row.facts ?? "{}");
    this.sharing.recompute(row.file_id, editor);
    const embeds = embedsOf(facts.facts);
    if (embeds.join(`
`) !== embedsBefore.join(`
`))
      this.sharing.setEmbeds(row.file_id, embeds, editor);
  }
  rereadFacts(fileId) {
    return this.sql.tx(() => {
      const row = getFile(this.sql, fileId);
      if (!row || row.deleted || row.kind !== "note")
        return { changed: false, chars: 0 };
      const read = this.segments.reread(fileId, row.path);
      if (read.facts.facts === row.facts)
        return { changed: false, chars: read.chars };
      if (sameButReader(row.facts, read.facts.facts)) {
        this.sql.run("UPDATE files SET facts = ? WHERE file_id = ?", read.facts.facts, fileId);
        this.subs.touched(fileId);
        return { changed: false, chars: read.chars };
      }
      this.noteFactsChanged(REREAD, row, read.facts);
      this.subs.touched(fileId);
      return { changed: true, chars: read.chars };
    });
  }
  connected(conn) {
    try {
      this.people.authorize(conn.principal);
    } catch {
      conn.close(4001, "unauthorized");
    }
  }
  fullConns() {
    return [...this.options.conns()].filter((c) => !this.people.limited(c.principal.device));
  }
  message(conn, data) {
    this.meter.message();
    this.tick();
    let reader;
    try {
      reader = this.people.authorize(conn.principal);
      if (this.people.limited(conn.principal.device))
        throw new SyncError("forbidden");
    } catch {
      conn.close(4003, "revoked");
      return;
    }
    try {
      if (typeof data === "string")
        this.control(conn, reader, data);
      else
        this.frame(conn, reader, data);
    } catch (e) {
      const code = e instanceof SyncError ? e.code : "bad-request";
      const frame = typeof data === "string" ? null : decodeFrame(data);
      const file = frame && frame.type !== FRAME.awareness ? fileOfKey(frame.file) : undefined;
      if (file && code === "too-large")
        this.tooLarge.set(conn, new Set(this.tooLarge.get(conn)).add(file));
      if (file && code === "conflict" && this.tooLarge.get(conn)?.has(file))
        return this.deliverSubs();
      conn.send(JSON.stringify({ t: "error", code, ...file ? { file } : {} }));
    }
    this.deliverSubs();
  }
  tooLarge = new WeakMap;
  control(conn, reader, text) {
    const msg = parse(ClientMessage, safeJson(text));
    if (!msg)
      throw new SyncError("bad-request");
    if (msg.t === "hello") {
      if (msg.v !== PROTOCOL_VERSION) {
        conn.close(4026, "outdated-client");
        return;
      }
      const welcome = {
        t: "welcome",
        person: conn.principal.person,
        device: conn.principal.device,
        head: this.files.head(),
        mark: this.appliedMark(conn.principal.device),
        version: SERVER_VERSION,
        notices: this.people.notices(conn.principal.person, conn.principal.device)
      };
      conn.send(JSON.stringify(welcome));
      return;
    }
    if (msg.t === "close") {
      conn.open.delete(msg.file);
      conn.save();
      const person = conn.principal.person;
      const openElsewhere = [...this.options.conns()].some((c) => c !== conn && c.principal.person === person && c.open.has(msg.file));
      if (msg.left === true && !openElsewhere && this.sharing.closed(msg.file, person))
        this.tick();
      return;
    }
    if (msg.t === "mark") {
      this.applyMark(conn.principal.device, msg.n);
      return;
    }
    if (msg.t === "subscribe") {
      const answer = this.subs.register(reader, conn.principal.device, msg.sub);
      conn.send(JSON.stringify({ t: "sub-answer", ...answer }));
      return;
    }
    if (msg.t === "unsubscribe") {
      this.subs.unregister(conn.principal.device, msg.id);
      return;
    }
    if (msg.presence) {
      const seen = this.visibleFile(reader, msg.file);
      if (!seen)
        throw new SyncError("not-found");
      conn.open.add(msg.file);
      conn.save();
      const answer = { t: "opened", file: msg.file, update: "", sv: "", level: seen.level === "edit" ? "edit" : "read", layout: 0, keys: [msg.file], presence: true };
      conn.send(JSON.stringify(answer));
      return;
    }
    const level = this.readable(reader, msg.file);
    const layout = this.segments.layout(msg.file);
    this.tooLarge.get(conn)?.delete(msg.file);
    conn.open.add(msg.file);
    conn.save();
    const lvl = level === "edit" ? "edit" : "read";
    if (layout.keys.length === 1 && layout.keys[0] === msg.file) {
      const state = this.notes.state(msg.file, fromBase64(msg.sv));
      conn.send(JSON.stringify({ t: "opened", file: msg.file, update: toBase64(state.update), sv: toBase64(state.sv), level: lvl, layout: layout.layout, keys: layout.keys }));
      return;
    }
    const svs = {};
    const missing = [];
    for (const key of layout.keys) {
      const theirs = msg.svs?.[key];
      const state = this.notes.state(key, theirs ? fromBase64(theirs) : encodeStateVector(new Doc));
      svs[key] = toBase64(state.sv);
      missing.push([key, state.update]);
    }
    conn.send(JSON.stringify({ t: "opened", file: msg.file, update: "", sv: "", level: lvl, layout: layout.layout, keys: layout.keys, svs }));
    for (const [key, update] of missing)
      if (update.length > 2)
        conn.send(encodeFrame({ type: FRAME.update, file: key, payload: update }));
  }
  frame(conn, reader, data) {
    const frame = decodeFrame(data);
    const fileId = frame ? fileOfKey(frame.file) : "";
    if (!frame || !conn.open.has(fileId))
      throw new SyncError("bad-request");
    if (frame.type === FRAME.update || frame.type === FRAME.updates) {
      let parts = [[frame.file, frame.payload]];
      if (frame.type === FRAME.updates) {
        parts = decodeUpdates(frame.payload);
        if (!parts || frame.file !== fileId || parts.some(([k]) => fileOfKey(k) !== fileId))
          throw new SyncError("bad-request");
      }
      try {
        this.applyNoteUpdates(reader, fileId, parts, conn, `${conn.principal.device}:live`);
      } catch (e) {
        if (e instanceof SyncError && e.code === "old-epoch") {
          const layout = this.segments.layout(fileId);
          conn.send(JSON.stringify({ t: "layout", file: fileId, layout: layout.layout, keys: layout.keys }));
          return;
        }
        throw e;
      }
      return;
    }
    const seen = this.visibleFile(reader, fileId);
    if (!seen)
      throw new SyncError("not-found");
    const payload = seen.level === "edit" ? frame.payload : withoutFields(frame.payload, IN_HAND_FIELDS);
    if (!payload)
      return;
    const row = getFile(this.sql, fileId);
    const out = encodeFrame(payload === frame.payload ? frame : { ...frame, payload });
    for (const other of this.fullConns()) {
      if (other === conn || !other.open.has(fileId))
        continue;
      if (this.levelOf(other, row) !== "hidden")
        other.send(out);
    }
  }
  applyNoteUpdate(reader, key, update, from, source) {
    this.applyNoteUpdates(reader, fileOfKey(key), [[key, update]], from, source);
  }
  applyNoteUpdates(reader, fileId, parts, from, source) {
    const row = getFile(this.sql, fileId);
    if (!row || row.kind !== "note" || row.deleted)
      throw new SyncError("not-found");
    const level = this.sharing.level(reader, row);
    if (level === "hidden")
      throw new SyncError("not-found");
    if (level !== "edit") {
      if (parts.every(([key, update]) => this.segments.has(key, update)))
        return;
      throw new SyncError("forbidden");
    }
    let split = null;
    let logged = true;
    const changed = [];
    let result;
    try {
      result = this.sql.tx(() => {
        const keysBefore = this.segments.layout(fileId).keys;
        const pre = new Map;
        const post = new Map;
        let facts = null;
        for (const [key, update] of parts) {
          const applied = this.segments.apply(key, update, row.path, false, from !== null);
          if (!applied)
            continue;
          changed.push([key, applied.update]);
          if (!pre.has(key))
            pre.set(key, applied.before);
          post.set(key, applied.after);
          if (applied.facts)
            facts = applied.facts;
        }
        if (!changed.length)
          return null;
        if (source !== null) {
          const cut = () => {
            let removed = 0;
            let base = 0;
            for (const [key, was] of pre) {
              removed += changeBetween(was, post.get(key))?.remove ?? 0;
              base += was.length;
            }
            return { removed, base };
          };
          if (this.history.due(fileId, source, cut)) {
            const before = keysBefore.map((k) => pre.get(k) ?? this.notes.text(k)).join("");
            if (before !== "")
              this.history.keep(fileId, before, reader.person);
          }
          this.history.changedBy(fileId, source);
        }
        if (facts)
          this.noteFactsChanged(reader.person, row, facts);
        this.sharing.typed(row, reader.person);
        for (const [key] of changed) {
          const near = this.segments.splitIfNear(key, row.path, false);
          if (near) {
            this.noteFactsChanged(reader.person, getFile(this.sql, fileId), near.facts);
            split = near.layout;
            break;
          }
        }
        logged = this.logNote(fileId, row.path);
        return true;
      });
    } catch (e) {
      if (changed.length)
        this.segments.forget(fileId);
      throw e;
    }
    if (!result)
      return;
    const updated = getFile(this.sql, fileId);
    const outs = changed.map(([key, update]) => encodeFrame({ type: FRAME.update, file: key, payload: update }));
    for (const other of this.fullConns()) {
      if (!other.open.has(fileId) || other === from)
        continue;
      if (this.levelOf(other, updated) === "hidden") {
        other.open.delete(fileId);
        other.save();
        other.send(JSON.stringify({ t: "closed", file: fileId, reason: "hidden" }));
      } else
        for (const out of outs)
          other.send(out);
    }
    if (split)
      this.announceLayout(fileId, split);
    if (logged)
      this.announceHead();
  }
  logNote(fileId, path) {
    const gather = this.options.noteLogMs ?? LIMITS.noteLogMs;
    const last = this.sql.all("SELECT at FROM log WHERE file_id = ? AND action = 'note' AND person IS NULL ORDER BY seq DESC LIMIT 1", fileId)[0]?.at;
    const made = this.sql.all("SELECT created FROM files WHERE file_id = ?", fileId)[0]?.created;
    const wait = last !== undefined && made !== undefined && last <= made ? Math.min(gather, LIMITS.noteFirstLogMs) : gather;
    if (wait <= 0 || last === undefined || this.now() - last >= wait) {
      this.files.log(fileId, "note", path);
      if (this.sql.all("SELECT log_due AS d FROM files WHERE file_id = ?", fileId)[0]?.d != null)
        this.sql.run("UPDATE files SET log_due = NULL WHERE file_id = ?", fileId);
      return true;
    }
    const pending = this.sql.all("SELECT log_due AS d FROM files WHERE file_id = ?", fileId)[0]?.d;
    if (pending == null)
      this.sql.run("UPDATE files SET log_due = ? WHERE file_id = ?", last + wait, fileId);
    this.subs.touched(fileId);
    return false;
  }
  logDueNotes() {
    const due = this.sql.all("SELECT file_id, path, deleted FROM files WHERE log_due IS NOT NULL AND log_due <= ?", this.now());
    for (const f of due) {
      if (!f.deleted)
        this.files.log(f.file_id, "note", f.path);
      this.sql.run("UPDATE files SET log_due = NULL WHERE file_id = ?", f.file_id);
    }
    return due.length;
  }
  mark(p, n) {
    this.people.authorize(p);
    this.applyMark(p.device, n);
  }
  applyMark(device, n) {
    this.sql.tx(() => {
      this.sql.run("UPDATE devices SET applied_mark = MAX(applied_mark, ?) WHERE device_id = ?", n, device);
      this.sharing.marked(device, n);
    });
  }
  appliedMark(device) {
    return this.sql.all("SELECT applied_mark AS m FROM devices WHERE device_id = ?", device)[0]?.m ?? 0;
  }
  readable(reader, fileId) {
    const seen = this.visibleNote(reader, fileId);
    if (!seen)
      throw new SyncError("not-found");
    return seen.level;
  }
  visibleNote(reader, fileId) {
    const row = getFile(this.sql, fileId);
    if (!row || row.deleted || row.kind !== "note")
      return null;
    const level = this.sharing.level(reader, row);
    return level === "hidden" ? null : { row, level };
  }
  visibleFile(reader, fileId) {
    const row = getFile(this.sql, fileId);
    if (!row || row.deleted)
      return null;
    const level = this.sharing.level(reader, row);
    return level === "hidden" ? null : { row, level };
  }
  levelOf(conn, row) {
    const reader = this.people.readerFor(conn.principal.person);
    return reader ? this.sharing.level(reader, row) : "hidden";
  }
  closeEverywhere(fileId, reason) {
    for (const c of this.fullConns()) {
      if (!c.open.delete(fileId))
        continue;
      c.save();
      c.send(JSON.stringify({ t: "closed", file: fileId, reason }));
    }
    this.segments.forget(fileId);
  }
  enforceOpen() {
    for (const c of this.fullConns()) {
      for (const fileId of [...c.open]) {
        const row = getFile(this.sql, fileId);
        if (row && !row.deleted && this.levelOf(c, row) !== "hidden")
          continue;
        c.open.delete(fileId);
        c.save();
        c.send(JSON.stringify({ t: "closed", file: fileId, reason: "hidden" }));
      }
    }
  }
  announceHead() {
    this.deliverSubs();
    const msg = JSON.stringify({ t: "head", head: this.files.head() });
    for (const c of this.fullConns())
      c.send(msg);
  }
  kick(match) {
    for (const c of this.options.conns())
      if (match(c))
        c.close(4003, "revoked");
  }
}
function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
function sameButReader(kept, read) {
  const unstamped = (text) => {
    const facts = safeJson(text);
    if (!facts || typeof facts !== "object" || Array.isArray(facts))
      return null;
    const { reader: _reader, ...rest } = facts;
    return JSON.stringify(rest);
  };
  if (kept === null)
    return false;
  const a = unstamped(kept);
  return a !== null && a === unstamped(read);
}

// src/http/zip.ts
var CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0;n < 256; n++) {
    let c = n;
    for (let k = 0;k < 8; k++)
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes) {
  let c = 4294967295;
  for (let i = 0;i < bytes.length; i++)
    c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ c >>> 8;
  return (c ^ 4294967295) >>> 0;
}
function zip(entries, when = new Date) {
  const encoder = new TextEncoder;
  const time = when.getHours() << 11 | when.getMinutes() << 5 | Math.floor(when.getSeconds() / 2);
  const date = Math.max(when.getFullYear(), 1980) - 1980 << 9 | when.getMonth() + 1 << 5 | when.getDate();
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.path);
    const crc = crc32(entry.bytes);
    const size = entry.bytes.length;
    const local = new Uint8Array(30 + name.length);
    const l = new DataView(local.buffer);
    l.setUint32(0, 67324752, true);
    l.setUint16(4, 20, true);
    l.setUint16(6, 2048, true);
    l.setUint16(8, 0, true);
    l.setUint16(10, time, true);
    l.setUint16(12, date, true);
    l.setUint32(14, crc, true);
    l.setUint32(18, size, true);
    l.setUint32(22, size, true);
    l.setUint16(26, name.length, true);
    local.set(name, 30);
    const central = new Uint8Array(46 + name.length);
    const c = new DataView(central.buffer);
    c.setUint32(0, 33639248, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 2048, true);
    c.setUint16(10, 0, true);
    c.setUint16(12, time, true);
    c.setUint16(14, date, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, size, true);
    c.setUint32(24, size, true);
    c.setUint16(28, name.length, true);
    c.setUint32(42, offset, true);
    central.set(name, 46);
    locals.push(local, entry.bytes);
    centrals.push(central);
    offset += local.length + size;
  }
  const centralSize = centrals.reduce((n, b) => n + b.length, 0);
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  e.setUint32(0, 101010256, true);
  e.setUint16(8, entries.length, true);
  e.setUint16(10, entries.length, true);
  e.setUint32(12, centralSize, true);
  e.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + end.length);
  let at = 0;
  for (const part of [...locals, ...centrals, end]) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

// src/http/join.ts
function deviceFamily(userAgent) {
  if (/Android/i.test(userAgent))
    return "android";
  if (/iPhone|iPad|iPod/i.test(userAgent))
    return "ios";
  if (/Windows/i.test(userAgent))
    return "windows";
  if (/Macintosh|Mac OS X/i.test(userAgent))
    return "mac";
  return "other";
}
var escape3 = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function readyVault(target, info, plugin) {
  const folder = vaultFolderName(info.vaultName);
  const encode = (value) => new TextEncoder().encode(JSON.stringify(value, null, "\t"));
  const join = { ...target, vaultName: info.vaultName };
  const entries = [
    ...OXIDIAN_CODE_FILES.filter((f) => plugin[f]).map((f) => ({ path: `${folder}/.obsidian/plugins/${OXIDIAN_PLUGIN_ID}/${f}`, bytes: plugin[f] })),
    { path: `${folder}/.obsidian/community-plugins.json`, bytes: encode([OXIDIAN_PLUGIN_ID]) },
    { path: `${folder}/${JOIN_FILE}`, bytes: encode(join) }
  ];
  return { name: `${folder}.zip`, bytes: zip(entries) };
}
function attachment(name) {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}
function joinPage(target, info, family, offers) {
  if (!info) {
    return page("This link no longer works", `<p>It has been used, it has expired, or it was cancelled. Join links work once.</p>
			<p>Ask the person who sent it for a new one.</p>`);
  }
  const base = joinUrl(target);
  const vaultName = escape3(info.vaultName);
  const by = escape3(info.by || "Someone");
  const intro = info.kind === "person" ? `<p><b>${by}</b> invited you to the Obsidian vault <b>${vaultName}</b>. Your notes stay in sync on every device you add.</p>` : `<p><b>${by}</b> made this link to add a device for <b>${escape3(info.personName ?? "")}</b> to the vault <b>${vaultName}</b>.</p>`;
  const expires = `<p class="small">This link works once, until ${escape3(new Date(info.expires).toUTCString())}. Opening this page doesn't use it up.</p>`;
  const trust = `<p class="small">When Obsidian opens the vault the first time, it may ask whether you trust the vault's author. Choose <b>Trust author and enable plugins</b>: that turns on Oxidian, which then joins by itself.</p>`;
  const noVault = offers.vault ? "" : `<p class="warn">The vault doesn't have Oxidian's own files yet, so there's nothing to download. Ask ${by} to open the vault in Obsidian once, with Oxidian's sync on, and then try again.</p>`;
  const zipStep = offers.vault ? `<p><a class="button" href="${escape3(base)}/vault.zip">Download your vault</a></p>
		<ol class="small"><li>Unzip it where you want the vault to live.</li>
		<li>In Obsidian, choose <b>Open folder as vault</b> and pick the unzipped folder <b>${escape3(vaultFolderName(info.vaultName))}</b>.</li></ol>` : "";
  const obsidianLink = `obsidian://oxidian-invite?${new URLSearchParams({ server: target.server, vault: target.vault, code: target.code })}`;
  const steps = {
    windows: offers.vault ? `<h2>On this computer</h2>
			<p><a class="button" href="${escape3(base)}/setup.exe">Download Oxidian setup</a></p>
			<p class="small">Run it. It installs Obsidian if you don't have it, asks where to put the vault, and opens it. Windows may say <b>Windows protected your PC</b>: choose <b>More info → Run anyway</b>.</p>` : "",
    android: `<h2>On this phone</h2>
			<ol><li><a class="button" href="${escape3(COMPANION_APK_URL)}">Get the Oxidian app</a>
			<p class="small">Android asks whether to allow installing apps from your browser: allow it, install, then come back here.</p></li>
			<li><a class="button" href="${escape3(appJoinLink(target, info.vaultName))}">Open in the app</a>
			<p class="small">The app joins, then offers <b>Install the vault on this phone</b>.</p></li></ol>`,
    ios: offers.vault ? `<h2>On this iPhone or iPad</h2>${zipStep}<p class="small">Unzip it in the Files app, under <b>On My iPhone → Obsidian</b>.</p>` : "",
    mac: offers.vault ? `<h2>On this Mac</h2>${zipStep}` : "",
    other: offers.vault ? `<h2>On this device</h2>${zipStep}` : ""
  };
  const others = ["windows", "android"].filter((f) => f !== family).map((f) => steps[f]).filter(Boolean).map((s) => s.replace(/<h2>/g, "<h3>").replace(/<\/h2>/g, "</h3>"));
  const zipLeads = family === "mac" || family === "ios" || family === "other";
  const anywhere = `${offers.vault && !zipLeads ? `<h3>A ready vault, for any device (Mac, iPhone, Linux…)</h3>${zipStep}<p class="small">On an iPhone or iPad, unzip it in the Files app, under <b>On My iPhone → Obsidian</b>.</p>` : ""}
		<h3>Already using Oxidian on this device?</h3>
		<p><a href="${escape3(obsidianLink)}">Open in Obsidian</a></p>
		<p class="small">Or in Obsidian, under <b>Settings → Oxidian → Sync</b>, paste: <code>${escape3(base)}</code></p>`;
  return page(`Join ${vaultName}`, `${intro}${noVault}${steps[family]}${trust}${expires}<details><summary>Other devices and ways</summary>${others.join("")}${anywhere}</details>`);
}
function page(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<title>${title}</title><style>
body{font:16px/1.5 system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1rem;color:#222}
h1{font-size:1.6rem}h2{font-size:1.2rem;margin-top:2rem}h3{font-size:1rem;margin-top:1.5rem}
.button{display:inline-block;background:#7c3aed;color:#fff;padding:.8rem 1.4rem;border-radius:.6rem;text-decoration:none;font-weight:600}
.small{font-size:.9rem;color:#555}.warn{background:#fff4e5;padding:.6rem .8rem;border-radius:.4rem}
code{word-break:break-all;background:#f3f0ff;padding:.1rem .3rem;border-radius:.3rem}ol{padding-left:1.2rem}li{margin:.6rem 0}
details{margin-top:2rem}summary{cursor:pointer;font-weight:600}
@media (prefers-color-scheme:dark){body{background:#1e1e1e;color:#ddd}.small{color:#aaa}code{background:#2d2640}.warn{background:#3a2c14}}
</style></head><body><h1>${title}</h1>${body}</body></html>`;
}

// src/http/router.ts
var json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json", "x-oxidian-protocol": String(PROTOCOL_VERSION) } });
var fail = (code) => json({ error: code }, statusFor(code));
var ROUTE = /^\/api\/vaults\/([A-Za-z0-9-][A-Za-z0-9_-]{0,63})\/(.+)$/;
async function handle(request, platform) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: CORS });
  let response;
  try {
    response = await route(request, platform);
  } catch (e) {
    if (e instanceof SyncError && e.code === "changed")
      response = json({ error: e.code, current: e.detail ?? {} }, statusFor(e.code));
    else if (e instanceof SyncError)
      response = fail(e.code);
    else {
      console.error(e);
      response = fail("bad-request");
    }
  }
  if (!response || response.status === 101)
    return response;
  for (const [k, v] of Object.entries(CORS))
    response.headers.set(k, v);
  return response;
}
var CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
  "access-control-allow-headers": "authorization,content-type,x-oxidian-protocol"
};
async function route(request, platform) {
  const url = new URL(request.url);
  if (url.pathname === "/api/health") {
    const repo = platform.repo && /^[\w.-]+\/[\w.-]+$/.test(platform.repo) ? platform.repo : undefined;
    return json({ ok: true, protocol: PROTOCOL_VERSION, version: SERVER_VERSION, autoUpdate: await platform.setup.autoUpdate(), ...repo ? { repo } : {} });
  }
  if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/setup")) {
    const state = await platform.setup.pageOpened();
    return new Response(setupPage(url.origin, state, platform.setup.open(state)), {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }
    });
  }
  const join = JOIN.exec(url.pathname);
  if (join && request.method === "GET")
    return joinRoute(request, platform, join[1], join[2], join[3] ?? "");
  const secret = platform.secret || await platform.setup.secret();
  const m = ROUTE.exec(url.pathname);
  if (!m)
    return fail("not-found");
  const [, vaultId, rest] = m;
  const vault = platform.vault(vaultId);
  const client = request.headers.get("x-oxidian-protocol");
  if (client && Number(client) !== PROTOCOL_VERSION)
    return fail("outdated-client");
  const method = request.method;
  const call = async (name, ...args) => {
    const reply = await vault.call(name, args);
    if (!reply.ok)
      throw new SyncError(reply.code, undefined, reply.detail);
    return reply.value;
  };
  const body = async (schema) => {
    const value = parse(schema, await request.json().catch(() => null));
    if (!value)
      throw new SyncError("bad-request");
    return value;
  };
  if (method === "POST" && rest === "setup") {
    const req = await body(SetupRequest);
    const byKey = !!platform.setupKey && !!req.setupKey && timingSafeEqual(req.setupKey, platform.setupKey);
    if (!byKey) {
      const again = await platform.setup.retried(vaultId, req.publicKey);
      if (again) {
        await platform.vaults.add(vaultId);
        return json(again);
      }
      if (!req.claimCode || !await platform.setup.check(req.claimCode))
        return fail("forbidden");
    }
    const joined = await call("setup", req.personName, req.deviceName, req.publicKey, vaultId);
    if (!byKey && !await platform.setup.claim(req.claimCode, { vault: vaultId, publicKey: req.publicKey, ...joined })) {
      return fail("forbidden");
    }
    await platform.vaults.add(vaultId);
    return json(joined);
  }
  if (!await platform.vaults.has(vaultId))
    return fail("not-found");
  if (method === "POST" && rest === "claim") {
    const req = await body(ClaimRequest);
    const recoveryHash = await sha256(utf8.encode(req.code));
    return json(await call("claim", req.code, req.personName, req.deviceName, req.publicKey, vaultId, recoveryHash, req.phone === true));
  }
  if (method === "POST" && rest === "session") {
    const req = await body(SessionRequest);
    if (Math.abs(Date.now() - req.at) > LIMITS.clockSkewMs)
      return fail("unauthorized");
    const key = await call("deviceKey", req.deviceId);
    if (!key) {
      const removed = await call("removal", req.deviceId);
      if (removed && await verifyEd25519(removed.publicKey, sessionChallenge(vaultId, req.deviceId, req.at), req.signature)) {
        return json({ error: "revoked", removed: { at: removed.at, by: removed.by, byRecovery: removed.byRecovery } }, statusFor("revoked"));
      }
      return fail("unauthorized");
    }
    const ok = await verifyEd25519(key.publicKey, sessionChallenge(vaultId, req.deviceId, req.at), req.signature);
    if (!ok)
      return fail("unauthorized");
    await call("signedIn", req.deviceId, req.build ?? null);
    const who = { vault: vaultId, person: key.personId, device: req.deviceId };
    return json({ token: await issueToken(secret, who, "s", LIMITS.sessionMs), expires: Date.now() + LIMITS.sessionMs, ...who });
  }
  if (method === "GET" && rest === "socket") {
    const who = await verifyToken(secret, url.searchParams.get("ticket") ?? "", "t", vaultId);
    if (!who)
      return fail("unauthorized");
    if (request.headers.get("upgrade")?.toLowerCase() !== "websocket")
      return fail("bad-request");
    return platform.upgrade(request, vaultId, who);
  }
  const auth = request.headers.get("authorization") ?? "";
  const p = auth.startsWith("Bearer ") ? await verifyToken(secret, auth.slice(7), "s", vaultId) : null;
  if (!p)
    return fail("unauthorized");
  if (method === "POST" && rest === "ticket") {
    await call("device", p);
    return json({ ticket: await issueToken(secret, p, "t", LIMITS.ticketMs) });
  }
  if (method === "POST" && rest === "invites") {
    const req = await body(InviteRequest);
    const passed = !!req.stepUp && await stepUpPassed(await call("stepUpKey", p), vaultId, p.device, req.kind, req.stepUp, Date.now());
    const stepUp = passed ? req.stepUp.at : false;
    return json({ code: await call("invite", p, req.kind, req.admin, req.folders, req.personId, req.vaultName, stepUp) });
  }
  if (method === "GET" && rest === "invites")
    return json({ invites: await call("openInvites", p) });
  if (method === "POST" && rest === "invites/cancel") {
    const req = await body(CancelInviteRequest);
    await call("cancelInvite", p, req.code);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "recovery") {
    const code = randomId(24);
    const made = await call("setRecovery", p, await sha256(utf8.encode(code)));
    return json({ code, ...made });
  }
  if (method === "GET" && rest === "recovery")
    return json(await call("recovery", p));
  if (method === "GET" && rest === "notices")
    return json({ notices: await call("notices", p) });
  if (method === "GET" && rest === "usage")
    return json({ hours: await call("usage", p, Number(url.searchParams.get("hours") ?? 48)) });
  if (method === "POST" && rest === "notices/seen") {
    const req = await body(SeenRequest);
    await call("seeNotices", p, req.id);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "recovery/cancel") {
    await call("cancelRecovery", p);
    return json({ ok: true });
  }
  if (method === "GET" && rest === "people")
    return json(await call("listPeople", p));
  if (method === "GET" && rest === "people/note-hold")
    return json({ ms: await call("noteHold", p) });
  if (method === "POST" && rest === "people/note-hold") {
    const req = await body(NoteHoldRequest);
    await call("setNoteHold", p, req.ms);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "people/color") {
    const req = await body(ColorRequest);
    await call("setColor", p, req.color);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "people/remove") {
    const req = await body(RemovePersonRequest);
    await call("removePerson", p, req.personId);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "devices/revoke") {
    const req = await body(RevokeDeviceRequest);
    await call("revokeDevice", p, req.deviceId);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "chunks/missing") {
    const req = await body(MissingRequest);
    return json({ missing: await call("missing", p, req.hashes) });
  }
  const chunk = /^chunks\/([0-9a-f]{64})$/.exec(rest);
  if (chunk && method === "PUT")
    return putChunk(request, platform, vaultId, chunk[1], p, call);
  if (chunk && method === "GET") {
    if (!await call("canReadChunk", p, chunk[1]))
      return fail("not-found");
    const data = await platform.blobs.get(`${vaultId}/${chunk[1]}`);
    if (!data)
      return fail("not-found");
    return new Response(data, { headers: { "content-type": "application/octet-stream" } });
  }
  if (method === "POST" && rest === "commit") {
    const req = await body(CommitRequest);
    for (const op of req.ops)
      if (op.op === "put" && await contentHash(op.chunks) !== op.hash)
        return fail("bad-hash");
    const facts = await Promise.all(req.ops.map((op) => wholeFileFacts(platform, vaultId, op)));
    return json({ results: await call("commit", p, req.ops, facts, req.marker ?? null, req.markAfter === true, true) });
  }
  if (method === "GET" && rest === "changes") {
    const since = Number(url.searchParams.get("since") ?? 0);
    if (!Number.isInteger(since) || since < 0)
      return fail("bad-request");
    return json(await call("changes", p, since));
  }
  if (method === "GET" && rest === "snapshot")
    return json(await call("snapshot", p));
  if (method === "GET" && rest === "invites/preview")
    return json(await call("invitePreview", p));
  if (method === "GET" && rest === "held")
    return json({ files: await call("heldFiles", p) });
  if (method === "GET" && rest === "sharing")
    return json(await call("sharingTree", p));
  if (method === "POST" && rest === "notes/heads") {
    const req = await body(NoteHeadsRequest);
    return json({ heads: await call("noteHeads", p, req.ids) });
  }
  if (method === "POST" && rest === "notes/texts") {
    const req = await body(NoteTextsRequest);
    return json(await call("noteTexts", p, req.ids));
  }
  if (method === "GET" && rest === "sharing/settings")
    return json({ settings: await call("pathSettings", p) });
  if (method === "POST" && rest === "sharing/settings") {
    const req = await body(PathSettingRequest);
    await call("setPathSetting", p, req.kind, req.target, req.level);
    return json({ ok: true });
  }
  const noteVersions = /^notes\/([A-Za-z0-9_-]{1,64})\/versions(?:\/(\d{1,9})(\/restore)?)?$/.exec(rest);
  if (noteVersions) {
    const [, id, n, restore] = noteVersions;
    if (method === "GET" && !n)
      return json(await call("noteVersions", p, id));
    if (method === "GET" && n && !restore)
      return json(await call("noteVersion", p, id, Number(n)));
    if (method === "POST" && n && restore)
      return json(await call("restoreNote", p, id, Number(n)));
    return fail("bad-request");
  }
  const versions = /^files\/([A-Za-z0-9_-]{1,64})\/versions$/.exec(rest);
  if (versions && method === "GET")
    return json(await call("versions", p, versions[1]));
  const builds = /^files\/([A-Za-z0-9_-]{1,64})\/builds$/.exec(rest);
  if (builds && method === "GET") {
    const min = url.searchParams.get("min") ?? "";
    const companion = url.searchParams.get("companion") ?? undefined;
    if (!isBuild(min) || companion !== undefined && !isBuild(companion))
      return fail("bad-request");
    return json(await call("fileBuilds", p, builds[1], min, companion));
  }
  if (method === "GET" && rest === "deleted")
    return json({ files: await call("deletedFiles", p) });
  if (method === "POST" && rest === "widget") {
    const req = await body(WidgetRequest);
    return json(await call("widgetCommand", p, req.cmd));
  }
  if (method === "POST" && rest === "server/auto-update") {
    const req = await body(AutoUpdateRequest);
    await call("requireAdmin", p);
    await platform.setup.setAutoUpdate(req.on);
    return json({ ok: true, autoUpdate: req.on });
  }
  if (method === "POST" && rest === "subscriptions") {
    const req = await body(SubscribeRequest);
    return json(await answerReadingBases(platform, vaultId, vault, "subscribe", [p, req.sub], [p, req.sub.id, "", undefined]));
  }
  const sub = /^subscriptions\/([A-Za-z0-9_-]{1,64})$/.exec(rest);
  if (sub && method === "GET") {
    const since = url.searchParams.get("since");
    const sinceVersion = since !== null && /^\d{1,12}$/.test(since) ? Number(since) : undefined;
    const cursor = url.searchParams.get("cursor") ?? "";
    const args = [p, sub[1], cursor, sinceVersion];
    return json(await answerReadingBases(platform, vaultId, vault, "subscription", args, cursor ? null : args));
  }
  if (sub && method === "DELETE") {
    await call("unsubscribe", p, sub[1]);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "push-token") {
    const req = await body(PushTokenRequest);
    await call("setPushToken", p, req.token);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "mark") {
    const req = await body(MarkRequest);
    await call("mark", p, req.n);
    return json({ ok: true });
  }
  if (method === "GET" && rest === "rules")
    return json({ rules: await call("rules", p) });
  if (method === "GET" && rest === "notes/find") {
    const q = url.searchParams.get("q") ?? "";
    const after = url.searchParams.get("after") ?? undefined;
    const kinds = url.searchParams.get("kinds")?.split(",");
    const id = url.searchParams.get("id") ?? undefined;
    if (q.length > 200 || after !== undefined && after.length > 4096 || id !== undefined && id.length > 64)
      return fail("bad-request");
    return json(await call("findNotes", p, q, { after, kinds, id }));
  }
  if (method === "POST" && rest === "devices/folders") {
    await call("device", p);
    return json({ folders: [] });
  }
  if (method === "GET" && rest === "device")
    return json(await call("device", p));
  if (method === "POST" && rest === "device/unpair") {
    await call("unpair", p);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "reminder-status") {
    const req = await body(ReminderStatusRequest);
    await call("reportReminders", p, req.on, req.plannedUntil);
    return json({ ok: true });
  }
  if (method === "GET" && rest === "reminder-status")
    return json(await call("reminderStatus", p));
  if (method === "POST" && rest === "device/step-up-key") {
    const req = await body(StepUpKeyRequest);
    const publicKey = await stepUpPublicKey(req.publicKey);
    if (!publicKey)
      return fail("bad-request");
    await call("setStepUpKey", p, publicKey);
    return json({ ok: true });
  }
  if (method === "POST" && rest === "chunks/bundle") {
    const req = await body(ChunkBundleRequest);
    return chunkBundle(platform, vaultId, req.hashes, await call("bundleChunks", p, req.hashes));
  }
  const presync = /^presync\/([A-Za-z0-9_-]{1,64})\/(snapshot|notes\/texts|chunks\/bundle|chunks\/([0-9a-f]{64}))$/.exec(rest);
  if (presync) {
    const [, code, what, hash] = presync;
    if (method === "GET" && what === "snapshot")
      return json(await call("presyncSnapshot", p, code));
    if (method === "POST" && what === "chunks/bundle") {
      const req = await body(ChunkBundleRequest);
      return chunkBundle(platform, vaultId, req.hashes, await call("presyncBundleChunks", p, code, req.hashes));
    }
    if (method === "POST" && what === "notes/texts") {
      const req = await body(NoteTextsRequest);
      return json(await call("presyncNoteTexts", p, code, req.ids));
    }
    if (method === "GET" && hash) {
      if (!await call("presyncCanReadChunk", p, code, hash))
        return fail("not-found");
      const data = await platform.blobs.get(`${vaultId}/${hash}`);
      if (!data)
        return fail("not-found");
      return new Response(data, { headers: { "content-type": "application/octet-stream" } });
    }
    return fail("bad-request");
  }
  if (method === "POST" && rest === "rules") {
    const req = await body(RulesRequest);
    await call("setRules", p, req.rules);
    return json({ ok: true });
  }
  const release = /^files\/([A-Za-z0-9_-]+)\/release$/.exec(rest);
  if (release && method === "POST") {
    await call("release", p, release[1]);
    return json({ ok: true });
  }
  const file = /^files\/([A-Za-z0-9_-]+)$/.exec(rest);
  if (file && method === "GET")
    return json(await call("file", p, file[1]));
  const layout = /^notes\/([A-Za-z0-9_-]+)\/layout$/.exec(rest);
  if (layout && method === "GET")
    return json(await call("noteLayout", p, layout[1]));
  if (layout && method === "POST") {
    const req = await body(LayoutRequest);
    return json(await call("proposeLayout", p, layout[1], req.base, req.replace, req.svs, req.segments));
  }
  const retired = /^notes\/([A-Za-z0-9_-]+(?:~\d{1,9})?)\/retired$/.exec(rest);
  if (retired && method === "GET")
    return json(await call("noteRetired", p, retired[1], url.searchParams.get("sv") ?? ""));
  const note = /^notes\/([A-Za-z0-9_-]+(?:~\d{1,9})?)$/.exec(rest);
  if (note && method === "GET")
    return json(await call("noteState", p, note[1], url.searchParams.get("sv") ?? ""));
  if (note && method === "POST") {
    const req = await body(NoteUpdateRequest);
    await call("noteUpdate", p, note[1], req.update);
    return json({ ok: true });
  }
  return fail("not-found");
}
function chunkBundle(platform, vaultId, hashes, sizes) {
  const plan = bundlePlan(sizes, LIMITS.chunkBundleBytes);
  return bundleResponse((hash) => platform.blobs.body(`${vaultId}/${hash}`), hashes, plan);
}
async function putChunk(request, platform, vaultId, hash, p, call) {
  const length = Number(request.headers.get("content-length") ?? NaN);
  if (length > LIMITS.chunkMax)
    return fail("too-large");
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > LIMITS.chunkMax)
    return fail("too-large");
  if (await sha256(bytes) !== hash)
    return fail("bad-hash");
  const missing = await call("missing", p, [hash]);
  if (missing.length) {
    await platform.blobs.put(`${vaultId}/${hash}`, bytes);
    await call("chunkPresent", p, hash, bytes.length);
  }
  return json({ ok: true });
}
async function wholeFileFacts(platform, vaultId, op) {
  if (op.op === "put" && isBasePath(op.path))
    return { base: await storedBaseText(platform, vaultId, op.size, op.chunks) };
  if (op.op !== "put" || classifyPath(op.path, { configDir: ".obsidian" }) !== "note")
    return null;
  const reader = createFactsReader(op.path);
  const decoder = new TextDecoder;
  for (const chunk of op.chunks) {
    const data = await platform.blobs.get(`${vaultId}/${chunk.hash}`);
    if (!data)
      return { private: true, facts: JSON.stringify({ error: "missing" }) };
    if (data instanceof Uint8Array)
      reader.push(decoder.decode(data, { stream: true }));
    else
      for await (const piece of data)
        reader.push(decoder.decode(piece, { stream: true }));
  }
  reader.push(decoder.decode());
  const { facts } = reader.end(true);
  return { private: facts.ok ? isPrivate(facts.value.properties) : true, facts: JSON.stringify(storedFacts(facts)) };
}
async function storedBaseText(platform, vaultId, size, chunks) {
  if (size > BASE_READ_MAX)
    return TOO_LARGE2;
  const bytes = await readChunks(platform, vaultId, chunks);
  if (!bytes)
    return JSON.stringify({ error: "missing" });
  return baseFactsText(new TextDecoder().decode(bytes));
}
async function answerReadingBases(platform, vaultId, vault, method, args, again) {
  const first = await vault.call(method, args);
  if (!first.ok)
    throw new SyncError(first.code, undefined, first.detail);
  if (!first.bases?.length || !again)
    return first.value;
  const read = await Promise.all(first.bases.map((b) => readBase(platform, vaultId, b)));
  const stored = await vault.call("setBaseFacts", [read]);
  if (!stored.ok) {
    console.error(`[oxidian-server] storing the facts of stored bases in vault ${vaultId} failed: ${stored.code}`);
    return first.value;
  }
  const answer = await vault.call("subscription", again);
  if (!answer.ok)
    throw new SyncError(answer.code, undefined, answer.detail);
  return answer.value;
}
async function readBase(platform, vaultId, base) {
  try {
    return { fileId: base.fileId, hash: base.hash, facts: await storedBaseText(platform, vaultId, base.size, base.chunks) };
  } catch (e) {
    console.error(`[oxidian-server] reading base ${base.fileId} of vault ${vaultId} failed`, e);
    return { fileId: base.fileId, hash: base.hash, facts: null };
  }
}
var JOIN = /^\/join\/([A-Za-z0-9-][A-Za-z0-9_-]{0,63})\/([A-Za-z0-9_-]{8,64})(?:\/(vault\.zip|setup\.exe|info|folders))?\/?$/;
var noStore = { "cache-control": "no-store", "x-robots-tag": "noindex" };
var html = (body, status = 200) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", ...noStore } });
async function joinRoute(request, platform, vaultId, code, what) {
  const origin = new URL(request.url).origin;
  const target = joinTarget(origin, vaultId, code);
  const known = target && await platform.vaults.has(vaultId);
  const vault = known ? platform.vault(vaultId) : null;
  const ask = async (name, ...args) => {
    const reply = await vault.call(name, args);
    return reply.ok ? reply.value : null;
  };
  const info = vault ? await ask("peekInvite", code) : null;
  if (what === "info")
    return info ? json(info) : fail("invite-used");
  if (what === "folders") {
    if (!info)
      return fail("invite-used");
    const version = await vaultPluginVersion(platform, vaultId, code, ask);
    if (!version || olderVersion(version, JOIN_CHOICES_PLUGIN))
      return fail("plugin-too-old");
    const params = new URL(request.url).searchParams;
    const nested = params.get("nested") === "1";
    const withFiles = params.get("files") === "1";
    const reply = await vault.call("joinFolders", [code, nested, withFiles]);
    if (!reply.ok && reply.code === "forbidden")
      return fail("forbidden");
    const folders = reply.ok ? reply.value : null;
    if (!folders)
      return fail("invite-used");
    const answer = json(folders);
    for (const [k, v] of Object.entries(noStore))
      answer.headers.set(k, v);
    return answer;
  }
  const family = deviceFamily(request.headers.get("user-agent") ?? "");
  if (!target || !info)
    return html(joinPage({ server: origin, vault: vaultId, code }, null, family, { vault: false }), 404);
  const files = {};
  let hasVault = what === "setup.exe";
  if (what === "")
    hasVault = !!await ask("joinPluginFile", code, "main.js");
  if (what === "vault.zip") {
    for (const name of OXIDIAN_CODE_FILES) {
      const file = await ask("joinPluginFile", code, name);
      const bytes = file && await readChunks(platform, vaultId, file.chunks);
      if (bytes)
        files[name] = bytes;
    }
    hasVault = !!files["main.js"];
  }
  if (what === "" || !hasVault)
    return html(joinPage(target, info, family, { vault: hasVault }), hasVault ? 200 : 404);
  if (what === "vault.zip") {
    if (!files["manifest.json"])
      return html(joinPage(target, info, family, { vault: false }), 404);
    const ready = readyVault(target, info, files);
    return new Response(ready.bytes, {
      headers: { "content-type": "application/zip", "content-disposition": attachment(ready.name), ...noStore }
    });
  }
  const repo = SERVER_REPO;
  const fetchOut = platform.fetchOut ?? ((u) => fetch(u, { redirect: "follow" }));
  const upstream = await fetchOut(`https://github.com/${repo}/releases/latest/download/${INSTALLER_ASSET}`).catch((e) => {
    console.error("fetching the setup program failed", e);
    return null;
  });
  if (!upstream?.ok || !upstream.body) {
    const page = joinPage(target, info, family, { vault: true }).replace("<h1>", `<p class="warn">The setup program isn't available right now. Use <b>Download your vault</b> under <b>Other devices and ways</b> instead.</p><h1>`);
    return html(page, 503);
  }
  return new Response(upstream.body, {
    headers: { "content-type": "application/vnd.microsoft.portable-executable", "content-disposition": attachment(installerFileName(target)), ...noStore }
  });
}
async function vaultPluginVersion(platform, vaultId, code, ask) {
  const file = await ask("joinPluginFile", code, "manifest.json");
  const bytes = file && await readChunks(platform, vaultId, file.chunks);
  if (!bytes)
    return null;
  let manifest;
  try {
    manifest = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
  const version = manifest?.version;
  return typeof version === "string" && /^\d+\.\d+\.\d+$/.test(version) ? version : null;
}
async function readChunks(platform, vaultId, chunks) {
  const parts = [];
  for (const chunk of chunks) {
    const data = await platform.blobs.get(`${vaultId}/${chunk.hash}`);
    if (!data)
      return null;
    parts.push(data instanceof Uint8Array ? data : new Uint8Array(await new Response(data).arrayBuffer()));
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

// src/worker/fetch.ts
var setupCache = null;
function serverSetup(env) {
  setupCache ??= new ServerSetup({
    async get() {
      const obj = await env.CHUNKS.get("_server/state.json");
      return obj ? { value: await obj.text(), etag: obj.etag } : null;
    },
    async putIf(value, etag) {
      if (etag === null) {
        if (await env.CHUNKS.head("_server/state.json"))
          return false;
        await env.CHUNKS.put("_server/state.json", value);
        return true;
      }
      return await env.CHUNKS.put("_server/state.json", value, { onlyIf: { etagMatches: etag } }) !== null;
    }
  });
  return setupCache;
}
function platform(env) {
  return {
    vault: (id) => {
      const stub = env.VAULT.getByName(id);
      return { call: (method, args) => stub.call(method, args) };
    },
    blobs: {
      async put(key, bytes) {
        await env.CHUNKS.put(key, bytes);
      },
      async get(key) {
        const obj = await env.CHUNKS.get(key);
        return obj ? new Uint8Array(await obj.arrayBuffer()) : null;
      },
      async body(key) {
        const obj = await env.CHUNKS.get(key);
        return obj ? { body: obj.body, size: obj.size } : null;
      }
    },
    vaults: {
      has: async (id) => await env.CHUNKS.head(`_vaults/${id}`) !== null,
      add: async (id) => void await env.CHUNKS.put(`_vaults/${id}`, "1")
    },
    setup: serverSetup(env),
    secret: env.SESSION_SECRET || undefined,
    setupKey: env.SETUP_KEY,
    repo: env.OXIDIAN_REPO || undefined,
    upgrade(request, vaultId, principal) {
      const url = new URL("https://vault.internal/socket");
      url.searchParams.set("principal", JSON.stringify(principal));
      return env.VAULT.getByName(vaultId).fetch(new Request(url, { headers: { upgrade: "websocket" } }));
    }
  };
}
async function fetch2(event) {
  return handle(event.request, platform(event.env));
}

// src/worker/do.vault.ts
import { DurableObject } from "cloudflare:workers";

// src/core/rpc.ts
var RPC_METHODS = [
  "setup",
  "claim",
  "deviceKey",
  "removal",
  "invite",
  "invitePreview",
  "openInvites",
  "cancelInvite",
  "peekInvite",
  "joinPluginFile",
  "joinFolders",
  "signedIn",
  "setRecovery",
  "recovery",
  "cancelRecovery",
  "notices",
  "seeNotices",
  "requireAdmin",
  "listPeople",
  "setColor",
  "noteHold",
  "setNoteHold",
  "fileBuilds",
  "revokeDevice",
  "removePerson",
  "missing",
  "chunkPresent",
  "canReadChunk",
  "commit",
  "mark",
  "changes",
  "snapshot",
  "file",
  "noteState",
  "noteUpdate",
  "noteLayout",
  "noteRetired",
  "proposeLayout",
  "rules",
  "setRules",
  "release",
  "heldFiles",
  "pathSettings",
  "setPathSetting",
  "sharingTree",
  "noteHeads",
  "noteTexts",
  "subscribe",
  "subscription",
  "unsubscribe",
  "setPushToken",
  "widgetCommand",
  "versions",
  "deletedFiles",
  "noteVersions",
  "noteVersion",
  "restoreNote",
  "usage",
  "findNotes",
  "device",
  "unpair",
  "reportReminders",
  "reminderStatus",
  "setBaseFacts",
  "stepUpKey",
  "setStepUpKey",
  "presyncSnapshot",
  "presyncNoteTexts",
  "presyncCanReadChunk",
  "bundleChunks",
  "presyncBundleChunks"
];
var OPEN = new Set(["setup", "claim", "deviceKey", "removal", "peekInvite", "joinPluginFile", "joinFolders", "signedIn"]);
var WIDGET = new Set([
  "subscribe",
  "subscription",
  "unsubscribe",
  "setPushToken",
  "widgetCommand",
  "findNotes",
  "device",
  "unpair",
  "reportReminders",
  "invite",
  "invitePreview",
  "stepUpKey",
  "setStepUpKey",
  "presyncSnapshot",
  "presyncNoteTexts",
  "presyncCanReadChunk",
  "presyncBundleChunks"
]);
var INTERNAL = new Set(["setBaseFacts"]);
var CARRY_BASES = new Set(["subscribe", "subscription"]);
function callCore(core, method, args) {
  if (!RPC_METHODS.includes(method))
    return { ok: false, code: "bad-request" };
  try {
    core.meter.request();
    core.tick();
    if (!OPEN.has(method) && !WIDGET.has(method) && !INTERNAL.has(method))
      core.requireFull(args[0]);
    const vault = args[0]?.vault;
    if (typeof vault === "string")
      core.rememberVault(vault);
    const fn = core[method];
    const value = fn.apply(core, args) ?? null;
    const bases = CARRY_BASES.has(method) ? core.basesToRead() : [];
    return bases.length ? { ok: true, value, bases } : { ok: true, value };
  } catch (e) {
    if (e instanceof SyncError)
      return e.code === "changed" ? { ok: false, code: e.code, detail: e.detail } : { ok: false, code: e.code };
    if (e instanceof Error && isErrorCode(e.message))
      return { ok: false, code: e.message };
    console.error("vault call failed", method, e);
    return { ok: false, code: "bad-request" };
  } finally {
    try {
      core.deliverSubs();
    } catch (e) {
      console.error("delivering subscription changes failed", method, e);
    }
  }
}

// src/core/push.ts
var DEFAULT_RELAY = "https://push.oxidian.app";
var OFF = new Set(["off", "false", "none", "no", "0", "disabled"]);
function relayAddress(setting) {
  const value = setting?.trim() ?? "";
  if (value === "")
    return DEFAULT_RELAY;
  if (OFF.has(value.toLowerCase()))
    return null;
  return relaySettingProblem(setting) ? null : value.replace(/\/+$/, "");
}
function relaySettingProblem(setting) {
  const value = setting?.trim() ?? "";
  if (value === "" || OFF.has(value.toLowerCase()))
    return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return `PUSH_RELAY "${value}" is not an address; push is off. Use an https:// address, or "off".`;
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol === "https:" || url.protocol === "http:" && local)
    return null;
  return `PUSH_RELAY "${value}" must be an https:// address; push is off.`;
}
var LOG_EVERY_MS = 10 * 60000;

class RelayClient {
  sql;
  relayUrl;
  fetcher;
  now;
  loggedAt = -Infinity;
  constructor(sql, relayUrl, fetcher = (i, init) => fetch(i, init), now = Date.now) {
    this.sql = sql;
    this.relayUrl = relayUrl;
    this.fetcher = fetcher;
    this.now = now;
  }
  async wake(device, token) {
    try {
      const reg = await this.registration();
      const wake = { serverId: reg.serverId, device, token, at: this.now() };
      const body = JSON.stringify(wake);
      const res = await this.fetcher(`${this.relayUrl}/wake`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-oxidian-signature": await relaySignature(reg.key, body) },
        body
      });
      if (res.status === 410) {
        this.sql.run("UPDATE devices SET push_token = NULL WHERE device_id = ? AND push_token = ?", device, token);
        return "gone";
      }
      if (res.status === 401)
        this.sql.run("DELETE FROM meta WHERE key = 'relay'");
      if (res.ok)
        return "sent";
      this.report(`the relay answered ${res.status} to a wake`);
      return "failed";
    } catch (e) {
      this.report(e instanceof Error ? e.message : String(e));
      return "failed";
    }
  }
  report(what) {
    const now = this.now();
    if (now - this.loggedAt < LOG_EVERY_MS)
      return;
    this.loggedAt = now;
    console.warn(`[oxidian-server] push relay ${this.relayUrl}: ${what}. Phones still fetch every 15 minutes and when opened.`);
  }
  async registration() {
    const stored = this.sql.all("SELECT value FROM meta WHERE key = 'relay'")[0];
    if (stored)
      return JSON.parse(stored.value);
    const res = await this.fetcher(`${this.relayUrl}/register`, { method: "POST" });
    if (!res.ok)
      throw new Error(`relay registration failed (${res.status})`);
    const reg = await res.json();
    this.sql.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('relay', ?)", JSON.stringify(reg));
    return reg;
  }
}

// src/worker/do.vault.ts
class VaultRoom extends DurableObject {
  core;
  conns = new WeakMap;
  constructor(ctx, env) {
    super(ctx, env);
    const storage = ctx.storage;
    let depth = 0;
    const sql = {
      all: (query, ...params) => storage.sql.exec(query, ...params).toArray(),
      run: (query, ...params) => {
        const cursor = storage.sql.exec(query, ...params);
        cursor.toArray();
        return cursor.rowsWritten;
      },
      tx(fn) {
        if (depth > 0)
          return fn();
        depth++;
        try {
          return storage.transactionSync(fn);
        } finally {
          depth--;
        }
      }
    };
    const relayProblem = relaySettingProblem(env.PUSH_RELAY);
    if (relayProblem)
      console.error(`[oxidian-server] ${relayProblem}`);
    const relayUrl = relayAddress(env.PUSH_RELAY);
    const relay = relayUrl ? new RelayClient(sql, relayUrl) : null;
    this.core = new VaultCore(sql, {
      conns: () => ctx.getWebSockets().map((ws) => this.wrap(ws)),
      push: relay ? (device, token) => ctx.waitUntil(relay.wake(device, token)) : undefined
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }
  async call(method, args) {
    const reply = callCore(this.core, method, args);
    await this.schedule();
    return reply;
  }
  async alarm() {
    this.core.meter.request();
    this.core.tick();
    const vault = this.core.gcDue() ? this.core.vaultId() : null;
    if (vault) {
      const hashes = this.core.collectGarbage();
      for (let i = 0;i < hashes.length; i += 1000) {
        const batch = hashes.slice(i, i + 1000);
        await this.env.CHUNKS.delete(batch.map((h) => `${vault}/${h}`));
        this.core.chunksDeleted(batch);
      }
    }
    await this.schedule();
  }
  async schedule() {
    const due = this.core.nextDue();
    if (due === null)
      return;
    const current = await this.ctx.storage.getAlarm();
    if (current === null || current > due) {
      await this.ctx.storage.setAlarm(due);
      this.core.meter.write();
    }
  }
  async fetch(request) {
    const principal = JSON.parse(new URL(request.url).searchParams.get("principal") ?? "null");
    if (!principal)
      return new Response("no principal", { status: 400 });
    this.core.meter.request();
    const pair = new WebSocketPair;
    const server = pair[1];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ principal, open: [] });
    this.core.connected(this.wrap(server));
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  async webSocketMessage(ws, message) {
    this.core.message(this.wrap(ws), typeof message === "string" ? message : new Uint8Array(message));
    await this.schedule();
  }
  webSocketClose(ws) {
    this.conns.delete(ws);
  }
  webSocketError(ws) {
    this.conns.delete(ws);
  }
  wrap(ws) {
    const hit = this.conns.get(ws);
    if (hit)
      return hit;
    const att = ws.deserializeAttachment();
    const open = new Set(att.open);
    const conn = {
      principal: att.principal,
      open,
      send: (data) => {
        try {
          ws.send(data);
        } catch {}
      },
      close: (code, reason) => ws.close(code, reason),
      save: () => ws.serializeAttachment({ principal: att.principal, open: [...open] })
    };
    this.conns.set(ws, conn);
    return conn;
  }
}

// src/worker/entry.ts
var entry_default = {
  fetch(request, env) {
    return fetch2({ request, env });
  }
};
export {
  VaultRoom,
  entry_default as default
};
