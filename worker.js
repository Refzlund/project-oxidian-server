// Oxidian sync server 0.1.34. Built from Project Oxidian; don't edit by hand.
// ../packages/protocol/src/limits.ts
var LIMITS = {
  liveBatchMs: 50,
  awarenessMs: 50,
  markEveryMs: 30000,
  noteLogMs: 30000,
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
  noteTextsBatch: 100,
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
function getGlobalMessage(lang) {
  return store$3?.get(lang);
}
var store$2;
function getSchemaMessage(lang) {
  return store$2?.get(lang);
}
var store$1;
function getSpecificMessage(reference, lang) {
  return store$1?.get(reference)?.get(lang);
}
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
function _isSameValueZero(value1, value2) {
  return value1 === value2 || Number.isNaN(value1) && Number.isNaN(value2);
}
function _isValidObjectKey(object$1, key) {
  return Object.prototype.hasOwnProperty.call(object$1, key) && key !== "__proto__" && key !== "prototype" && key !== "constructor";
}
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
function getFallback(schema, dataset, config$1) {
  return typeof schema.fallback === "function" ? schema.fallback(dataset, config$1) : schema.fallback;
}
function getDefault(schema, dataset, config$1) {
  return typeof schema.default === "function" ? schema.default(dataset, config$1) : schema.default;
}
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
  vaultName: optional(pipe(string(), minLength(1), maxLength(120)))
});
var CancelInviteRequest = object({ code: pipe(string(), minLength(1), maxLength(64)) });
var SessionRequest = object({
  deviceId: id,
  at: count,
  signature: b64,
  build: optional(pipe(string(), maxLength(40)))
});
var ColorRequest = object({ color: pipe(string(), regex(/^#[0-9a-fA-F]{6}$/)) });
var MissingRequest = object({
  hashes: pipe(array(hash), maxLength(LIMITS.missingBatch))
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
  object({ op: literal("note"), path, update: b64, mtime: count, segments: optional(pipe(array(b64), minLength(2), maxLength(200))) }),
  object({ op: literal("delete"), fileId: id, base: count }),
  object({ op: literal("rename"), fileId: id, to: path, base: count }),
  object({ op: literal("folder"), from: path, to: path })
]);
var CommitRequest = object({
  ops: pipe(array(CommitOpSchema), minLength(1), maxLength(LIMITS.commitBatch)),
  marker: optional(count)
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
  sort: optional(object({ prop: pipe(string(), maxLength(200)), desc: optional(boolean()) })),
  limit: optional(pipe(number(), integer(), minValue(1), maxValue(500))),
  zoneOffset: optional(pipe(number(), integer(), minValue(-840), maxValue(840))),
  zone: optional(pipe(string(), maxLength(64), regex(/^[A-Za-z0-9_+\-/]+$/))),
  locationProps: optional(pipe(array(pipe(string(), minLength(1), maxLength(200))), maxLength(10)))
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
var WidgetFoldersRequest = object({
  deviceId: id,
  folders: pipe(array(pipe(string(), minLength(1), maxLength(500))), minLength(1), maxLength(20))
});
var ReminderStatusRequest = object({ on: boolean(), plannedUntil: nullable(pipe(number(), integer(), minValue(0))) });
var ClientMessage = variant("t", [
  object({ t: literal("hello"), v: number() }),
  object({ t: literal("open"), file: id, sv: b64, svs: optional(record(segKey, b64)) }),
  object({ t: literal("close"), file: id }),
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
  linkedLocation: optional(object({ address: string(), coordinates: nullable(object({ lat: number(), lng: number() })) }))
});
var SubscriptionAnswerSchema = object({
  id: string(),
  version: number(),
  items: array(SubscriptionItemSchema),
  cursor: optional(string()),
  since: optional(number()),
  removed: optional(array(string()))
});
var CommandResultSchema = object({ fileId: string() });
var AddNoteResultSchema = object({ fileId: string(), path: string() });
var InkResultSchema = object({ fileId: nullable(string()), path: string(), deleted: boolean() });
var FindNotesAnswerSchema = object({
  notes: array(object({ fileId: string(), path: string(), basename: string() })),
  more: boolean()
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
var WidgetFoldersAnswerSchema = object({ folders: array(string()) });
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

// ../packages/protocol/src/index.ts
var PROTOCOL_VERSION = 1;
var OXIDIAN_PLUGIN_ID = "project-oxidian";
var PING = "ping";
var PONG = "pong";
var SERVER_VERSION = "0.1.34";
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
var FM_LINE_MAX = 65536;
var FM_SIZE_MAX = 1 << 20;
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
  v: 1,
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
// ../packages/metadata/src/frontmatter.ts
var FM_CLOSE = /^(?:---|\.\.\.)[ \t]*$/;
var newFm = () => ({
  props: {},
  line: "",
  size: 0,
  key: null,
  mode: "none",
  style: "",
  indent: -1,
  lines: []
});
var BAD = Symbol("bad");
var WIKI_VALUE = /^\[\[[^[\]]*\]\]$/;
var NUMBER = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/;
var REST_OK = /^[ \t]*(?:#.*)?$/;
function plain(p) {
  if (p === "true" || p === "True" || p === "TRUE")
    return true;
  if (p === "false" || p === "False" || p === "FALSE")
    return false;
  if (p === "null" || p === "Null" || p === "NULL" || p === "~")
    return null;
  if (NUMBER.test(p)) {
    const n = Number(p);
    if (Number.isFinite(n))
      return n;
  }
  return p;
}
function parseQuoted(s, i) {
  const q = s[i];
  let out = "";
  for (let j = i + 1;j < s.length; j++) {
    const c = s[j];
    if (q === "'") {
      if (c === "'") {
        if (s[j + 1] === "'") {
          out += "'";
          j++;
          continue;
        }
        return { value: out, end: j + 1 };
      }
      out += c;
      continue;
    }
    if (c === '"')
      return { value: out, end: j + 1 };
    if (c === "\\") {
      const e = s[++j];
      if (e === undefined)
        return null;
      if (e === "n")
        out += `
`;
      else if (e === "t")
        out += "\t";
      else if (e === "r")
        out += "\r";
      else if (e === "0")
        out += "\x00";
      else if (e === "u" || e === "x") {
        const len = e === "u" ? 4 : 2;
        const hex = s.slice(j + 1, j + 1 + len);
        if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length !== len)
          return null;
        out += String.fromCharCode(parseInt(hex, 16));
        j += len;
      } else
        out += e;
      continue;
    }
    out += c;
  }
  return null;
}
function parseFlow(s, i, depth) {
  if (depth > 32)
    return null;
  const out = [];
  let j = i + 1;
  const skip = () => {
    while (j < s.length && (s[j] === " " || s[j] === "\t"))
      j++;
  };
  skip();
  if (s[j] === "]")
    return { value: out, end: j + 1 };
  for (;; ) {
    skip();
    const c = s[j];
    if (c === undefined)
      return null;
    if (c === "]")
      return { value: out, end: j + 1 };
    if (c === ",")
      return null;
    if (c === "[") {
      const w = /^\[\[[^[\]]*\]\]/.exec(s.slice(j));
      if (w) {
        out.push(w[0]);
        j += w[0].length;
      } else {
        const r = parseFlow(s, j, depth + 1);
        if (!r)
          return null;
        out.push(r.value);
        j = r.end;
      }
    } else if (c === '"' || c === "'") {
      const r = parseQuoted(s, j);
      if (!r)
        return null;
      out.push(r.value);
      j = r.end;
    } else {
      let k = j;
      while (k < s.length && s[k] !== "," && s[k] !== "]" && s[k] !== "[")
        k++;
      const p = s.slice(j, k).trim();
      if (p === "" || p.startsWith("{") || /:\s|:$/.test(p))
        return null;
      out.push(plain(p));
      j = k;
    }
    skip();
    if (s[j] === ",") {
      j++;
      continue;
    }
    if (s[j] === "]")
      return { value: out, end: j + 1 };
    return null;
  }
}
function parseValue(v) {
  if (v.startsWith("#"))
    return null;
  if (v[0] === '"' || v[0] === "'") {
    const q = parseQuoted(v, 0);
    if (!q || !REST_OK.test(v.slice(q.end)))
      return BAD;
    return q.value;
  }
  const p = v.replace(/[ \t]+#.*$/, "");
  if (p[0] === "[") {
    if (WIKI_VALUE.test(p))
      return p;
    const r = parseFlow(p, 0, 0);
    if (!r || !REST_OK.test(p.slice(r.end)))
      return BAD;
    return r.value;
  }
  if (/:[ \t]/.test(p) || p.endsWith(":"))
    return BAD;
  return plain(p);
}
function endBlock(fm) {
  const key = fm.key;
  if (key !== null) {
    const lines = fm.lines;
    let end = lines.length;
    while (end > 0 && lines[end - 1] === "")
      end--;
    const content = lines.slice(0, end);
    let text = "";
    if (fm.style[0] === "|")
      text = content.join(`
`);
    else
      for (const l of content) {
        if (l === "")
          text += `
`;
        else if (text === "" || text.endsWith(`
`))
          text += l;
        else
          text += " " + l;
      }
    if (content.length > 0) {
      if (fm.style.includes("+"))
        text += `
`.repeat(lines.length - end + 1);
      else if (!fm.style.includes("-"))
        text += `
`;
    }
    fm.props[key] = text;
  }
  fm.key = null;
  fm.mode = "none";
  fm.style = "";
  fm.indent = -1;
  fm.lines = [];
}
function fmLine(fm, line) {
  if (fm.mode === "block") {
    if (line.trim() === "") {
      fm.lines.push("");
      return true;
    }
    const ind = line.length - line.trimStart().length;
    if (fm.indent < 0 && ind > 0)
      fm.indent = ind;
    if (ind > 0 && ind >= fm.indent) {
      fm.lines.push(line.slice(fm.indent));
      return true;
    }
    endBlock(fm);
  }
  const t = line.trim();
  if (t === "" || t.startsWith("#"))
    return true;
  const item = /^[ \t]*-(?:[ \t]+(.*))?$/.exec(line);
  if (item) {
    if (fm.key === null)
      return false;
    const raw = (item[1] ?? "").trim();
    const v = raw === "" ? null : parseValue(raw);
    if (v === BAD)
      return false;
    if (fm.mode === "none") {
      fm.props[fm.key] = [];
      fm.mode = "list";
    }
    fm.props[fm.key].push(v);
    return true;
  }
  if (/^\s/.test(line))
    return false;
  fm.key = null;
  fm.mode = "none";
  let key;
  let value;
  if (line[0] === '"' || line[0] === "'") {
    const q = parseQuoted(line, 0);
    if (!q)
      return false;
    const m = /^[ \t]*:(?:[ \t]+(.*))?$/.exec(line.slice(q.end));
    if (!m)
      return false;
    key = q.value;
    value = (m[1] ?? "").trim();
  } else {
    const m = /^(.*?)[ \t]*:(?:[ \t]+(.*))?$/.exec(line);
    if (!m)
      return false;
    key = m[1];
    value = (m[2] ?? "").trim();
    if (key === "" || /^[[\]{},&*!|>%@`]/.test(key))
      return false;
  }
  if (Object.prototype.hasOwnProperty.call(fm.props, key))
    return false;
  if (value === "" || value.startsWith("#")) {
    fm.props[key] = null;
    fm.key = key;
    return true;
  }
  const block = /^([|>][+-]?[1-9]?|[|>][1-9]?[+-]?)(?:[ \t]+#.*)?$/.exec(value);
  if (block) {
    fm.props[key] = "";
    fm.key = key;
    fm.mode = "block";
    fm.style = block[1];
    fm.indent = -1;
    fm.lines = [];
    return true;
  }
  const v = parseValue(value);
  if (v === BAD)
    return false;
  fm.props[key] = v;
  return true;
}
function fmFinish(fm) {
  if (fm.mode === "block")
    endBlock(fm);
  fm.key = null;
  fm.mode = "none";
}
function strings(v, out, depth = 0) {
  if (typeof v === "string")
    out.push(v);
  else if (Array.isArray(v) && depth < 32)
    for (const x of v)
      strings(x, out, depth + 1);
}
function fmFacts(props, tag, link) {
  for (const [k, v] of Object.entries(props)) {
    const lk = k.toLowerCase();
    if (lk === "tags" || lk === "tag") {
      const items = Array.isArray(v) ? v : [v];
      for (const item of items) {
        if (typeof item !== "string" && typeof item !== "number")
          continue;
        for (const part of String(item).split(/[\s,]+/)) {
          const t = part.replace(/^#+/, "");
          if (validTag(t))
            tag(t);
        }
      }
    }
    const all = [];
    strings(v, all);
    for (const s of all) {
      for (const m of s.matchAll(/\[\[([^[\]]*?)\]\]/g)) {
        const raw = m[1].split(/[|#]/)[0].trim();
        const t = resolveTarget(raw, false);
        if (t)
          link(t);
      }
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
    return { ok: false, error: { error: "frontmatter", message: "malformed or unterminated frontmatter" } };
  if (st.failed === "unknown")
    return { ok: false, error: { error: "unknown", message: "a link or tag is too long to read" } };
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
      this.replay(" ", p.sp);
      if (st.failed)
        return;
    }
    if (st.fm) {
      if (FM_CLOSE.test(st.fm.line))
        this.closeFm();
      else
        st.failed = "frontmatter";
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
      if (c === "\uFEFF")
        return;
      st.start = false;
      if (c === "-") {
        st.probe = { n: 1, sp: 0 };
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
    if (c === "-" && p.n < 3 && p.sp === 0) {
      p.n++;
      return;
    }
    if (p.n === 3 && (c === " " || c === "\t")) {
      p.sp++;
      return;
    }
    st.probe = null;
    if (p.n === 3 && c === `
`) {
      st.fm = newFm();
      return;
    }
    this.replay("-", p.n);
    this.replay(" ", p.sp);
    this.body(c);
  }
  fmChar(c) {
    const st = this.st;
    const fm = st.fm;
    if (c === `
`) {
      const line = fm.line;
      fm.line = "";
      if (FM_CLOSE.test(line))
        this.closeFm();
      else if (!fmLine(fm, line))
        st.failed = "frontmatter";
      return;
    }
    fm.size += c.length;
    if (fm.line.length >= FM_LINE_MAX || fm.size > FM_SIZE_MAX) {
      st.failed = "frontmatter";
      return;
    }
    fm.line += c;
  }
  closeFm() {
    const st = this.st;
    const fm = st.fm;
    fmFinish(fm);
    st.fm = null;
    st.line = newLine();
    this.acc.properties = fm.props;
    fmFacts(fm.props, (t) => this.acc.tag(t), (t) => this.acc.links.add(t));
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
function createFactsReader(path, start = START) {
  const st = structuredClone(start);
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
function frontmatterBlock(text) {
  const open = /^---[ \t]*\r?\n/.exec(text);
  if (!open)
    return "";
  let at = open[0].length;
  for (;; ) {
    const nl = text.indexOf(`
`, at);
    const end = nl < 0 ? text.length : nl;
    if (FM_CLOSE.test(text.slice(at, end).replace(/\r$/, "")))
      return text.slice(0, nl < 0 ? text.length : nl + 1);
    if (nl < 0)
      return "";
    at = nl + 1;
  }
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
class FilterEvalError extends Error {
}
var DAY = 86400000;
var isDate = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && ("date" in v);
var isFile = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && ("file" in v);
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
    case "name":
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
      return file.facts.links;
    case "embeds":
      return file.facts.embeds;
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
        return fileField(subject, fields[0]);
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
      if (e.op === "==")
        return eq(a, b);
      if (e.op === "!=")
        return !eq(a, b);
      if (e.op === "+" || e.op === "-") {
        const sign = e.op === "+" ? 1 : -1;
        const da = asDate(a);
        if (isDate(a) && typeof b === "string")
          return { date: addDuration(a.date, b, sign) };
        if (da !== null && isDate(b))
          return e.op === "-" ? da - b.date : null;
        if (typeof a === "number" && typeof b === "number")
          return a + sign * b;
        if (e.op === "+" && typeof a === "string")
          return a + String(b ?? "");
        return null;
      }
      const c = compare(a, b);
      if (c === null)
        return false;
      return e.op === ">" ? c > 0 : e.op === "<" ? c < 0 : e.op === ">=" ? c >= 0 : c <= 0;
    }
  }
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

// ../packages/filters/src/index.ts
var FUNCTIONS = new Set(["today", "now", "date", "if"]);
var METHODS = new Set([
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
function parseFilter(source, use) {
  try {
    return { ok: true, value: build(source, use) };
  } catch (e) {
    return { ok: false, error: { error: e instanceof Error ? e.message : String(e) } };
  }
}
function build(source, use) {
  if (typeof source === "string") {
    const expr = parseExpr(source);
    check2(expr, use);
    return { expr, source };
  }
  if (source && typeof source === "object" && !Array.isArray(source)) {
    const keys = Object.keys(source);
    if (keys.length !== 1 || !["and", "or", "not"].includes(keys[0]))
      throw new FilterSyntaxError("a group must be one of and, or, not");
    const list = source[keys[0]];
    if (!Array.isArray(list))
      throw new FilterSyntaxError(`"${keys[0]}" must hold a list`);
    const items = list.map((x) => build(x, use));
    return keys[0] === "and" ? { and: items } : keys[0] === "or" ? { or: items } : { not: items };
  }
  throw new FilterSyntaxError("a filter is an expression or an and/or/not group");
}
function check2(expr, use) {
  walk(expr, (e) => {
    if (e.k === "call" && !FUNCTIONS.has(e.fn))
      throw new FilterSyntaxError(`unknown function "${e.fn}"`);
    if (e.k === "method" && !METHODS.has(e.name))
      throw new FilterSyntaxError(`unknown method "${e.name}"`);
    if (e.k === "name" && e.path[0] === "formula")
      throw new FilterSyntaxError("formulas are not supported");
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
  return truthy(evaluate(ast.expr, file, ctx));
}
function dependsOnTime(ast) {
  if ("and" in ast)
    return ast.and.some(dependsOnTime);
  if ("or" in ast)
    return ast.or.some(dependsOnTime);
  if ("not" in ast)
    return ast.not.some(dependsOnTime);
  let found = false;
  walk(ast.expr, (e) => {
    if (e.k === "call" && (e.fn === "today" || e.fn === "now"))
      found = true;
  });
  return found;
}

// ../packages/calendar/src/dates.ts
var DAY2 = /^(\d{4})-(\d{2})-(\d{2})$/;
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
  const d = DAY2.exec(text);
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

// src/core/subscriptions.ts
var SUB_TEXT_MAX = 64 * 1024;
var INK_TEXT_MAX = 256 * 1024;
var PAGE_BYTES = 900 * 1024;
var SUBS_PER_DEVICE = 50;
var REMOVED_KEEP = 2000;

class Subscriptions {
  sql;
  ports;
  compiled = new Map;
  loaded = false;
  removedKeep = REMOVED_KEEP;
  pending = new Map;
  constructor(sql, ports) {
    this.sql = sql;
    this.ports = ports;
  }
  register(reader, device, spec) {
    const parsed = parseFilter(spec.filter, "subscription");
    if (!parsed.ok)
      throw new SyncError("bad-request", undefined, parsed.error);
    const existing = this.sql.all("SELECT COUNT(*) AS n FROM subscriptions WHERE device_id = ? AND sub_id != ?", device, spec.id)[0].n;
    if (existing >= SUBS_PER_DEVICE)
      throw new SyncError("too-large");
    if (spec.zone && zoneOffsetAt(spec.zone, 0) === null)
      throw new SyncError("bad-request", undefined, { error: `unknown time zone ${spec.zone}` });
    const recheck = dependsOnTime(parsed.value) ? midnightAfter(this.ports.now(), spec) : null;
    this.sql.tx(() => {
      const old = this.sql.all("SELECT version FROM subscriptions WHERE device_id = ? AND sub_id = ?", device, spec.id)[0];
      this.sql.run("DELETE FROM sub_items WHERE device_id = ? AND sub_id = ?", device, spec.id);
      this.sql.run("DELETE FROM sub_deps WHERE device_id = ? AND sub_id = ?", device, spec.id);
      this.sql.run(`INSERT INTO subscriptions (device_id, sub_id, person_id, spec, recheck_at, version, floor, stamped) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
				 ON CONFLICT (device_id, sub_id) DO UPDATE SET person_id = excluded.person_id, spec = excluded.spec,
				 recheck_at = excluded.recheck_at, version = excluded.version, floor = excluded.floor, stamped = excluded.stamped`, device, spec.id, reader.person, JSON.stringify(spec), recheck, (old?.version ?? 0) + 1, (old?.version ?? 0) + 1, (old?.version ?? 0) + 1);
      this.sql.run("DELETE FROM sub_removed WHERE device_id = ? AND sub_id = ?", device, spec.id);
      this.compiled.delete(key(device, spec.id));
      const sub = this.load(device, spec.id);
      for (const row of this.sql.all("SELECT * FROM files WHERE deleted = 0 AND scope = 'vault' OR (deleted = 0 AND owner = ?)", reader.person)) {
        const found = this.evaluate(sub, row);
        if (found)
          this.store(sub, row.file_id, found.item, found.via);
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
    return answer;
  }
  changesSince(sub, since) {
    const { row, spec } = sub;
    if (!Number.isInteger(since) || since < row.floor || since > row.version || spec.sort || spec.limit)
      return null;
    if (row.stamped !== row.version)
      return null;
    const answer = { id: row.sub_id, version: row.version, since, items: [], removed: [] };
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
    const row = getFile(this.sql, fileId);
    for (const sub of this.all())
      this.check(sub, fileId, row);
    const dependents = this.sql.all("SELECT DISTINCT device_id, sub_id, file_id FROM sub_deps WHERE dep_id = ? AND file_id != ?", fileId, fileId);
    for (const d of dependents) {
      const sub = this.load(d.device_id, d.sub_id);
      if (sub)
        this.check(sub, d.file_id, getFile(this.sql, d.file_id));
    }
  }
  tick() {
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
    for (const id of ids)
      this.check(sub, id, getFile(this.sql, id));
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
    const facts = factsOf(row);
    if (!facts)
      return null;
    const now = this.ports.now();
    const path = this.ports.path?.(sub.row.person_id, row) ?? row.path;
    const m = matchesOrError(sub.ast, { path, facts, size: row.size, mtime: row.mtime }, { now, zoneOffset: offsetOf(sub.spec, now) });
    if (!m.ok || !m.value)
      return null;
    const props = {};
    for (const p of sub.spec.props ?? []) {
      const found = Object.keys(facts.properties).find((k) => k.toLowerCase() === p.toLowerCase());
      if (found !== undefined)
        props[p] = facts.properties[found];
    }
    const item = { fileId: row.file_id, path, mtime: row.mtime, props };
    if (sub.spec.text && row.kind === "note") {
      const ink = propIn(facts.properties, PROP.ink)?.value;
      const max = ink === true || ink === "true" ? INK_TEXT_MAX : SUB_TEXT_MAX;
      const text = this.ports.text(row.file_id);
      if (text.length <= max)
        item.text = text;
    }
    const linked = this.ports.linked?.(sub.row.person_id, row, facts.properties, sub.spec.locationProps) ?? { place: null, via: [] };
    if (linked.place)
      item.linkedLocation = linked.place;
    return { item, via: linked.via };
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
    const parsed = parseFilter(spec.filter, "subscription");
    const ast = parsed.ok ? parsed.value : { expr: { k: "lit", v: false }, source: "false" };
    const c = { row, spec, ast };
    this.compiled.set(k, c);
    return c;
  }
}
var key = (device, subId) => `${device}\x00${subId}`;
var signature = (item) => JSON.stringify(item.linkedLocation ? [item.path, item.props, item.text ?? null, item.linkedLocation] : [item.path, item.props, item.text ?? null]);
function factsOf(row) {
  if (!row.facts)
    return row.kind === "note" ? null : EMPTY_FACTS;
  try {
    const f = JSON.parse(row.facts);
    return "error" in f ? null : f;
  } catch {
    return null;
  }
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
var map = (m, f) => {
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
var EqualityTraitSymbol = Symbol("Equality");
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
var isEmpty = (obj) => {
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
var isNode = typeof process !== "undefined" && process.release && /node|io\.js/.test(process.release.name) && Object.prototype.toString.call(typeof process !== "undefined" ? process : 0) === "[object process]";
var isMac = typeof navigator !== "undefined" ? /Mac/.test(navigator.platform) : false;
var params;
var args = [];
var computeParams = () => {
  if (params === undefined) {
    if (isNode) {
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
var getVariable = (name) => isNode ? undefinedToNull(process.env[name.toUpperCase().replaceAll("-", "_")]) : undefinedToNull(varStorage.getItem(name));
var hasConf = (name) => hasParam("--" + name) || getVariable(name) !== null;
var production = hasConf("production");
var forceColor = isNode && isOneOf(process.env.FORCE_COLOR, ["true", "1", "2"]);
var supportsColor = forceColor || !hasParam("--no-colors") && !hasConf("no-color") && (!isNode || process.stdout.isTTY) && (!isNode || hasParam("--color") || getVariable("COLORTERM") !== null || (getVariable("TERM") || "").includes("color"));

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/buffer.js
var createUint8ArrayFromLen = (len) => new Uint8Array(len);
var copyUint8Array = (uint8Array) => {
  const newBuf = createUint8ArrayFromLen(uint8Array.byteLength);
  newBuf.set(uint8Array);
  return newBuf;
};

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/pair.js
class Pair {
  constructor(left, right) {
    this.left = left;
    this.right = right;
  }
}
var create5 = (left, right) => new Pair(left, right);

// ../node_modules/.bun/lib0@0.2.120/node_modules/lib0/prng.js
var bool = (gen) => gen.next() >= 0.5;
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
var schemaSymbol = Symbol("0schema");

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

class Schema {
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

class $ConstructedBy extends Schema {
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

class $Custom extends Schema {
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

class $Literal extends Schema {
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

class $StringTemplate extends Schema {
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
var isOptionalSymbol = Symbol("optional");

class $Optional extends Schema {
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

class $Never extends Schema {
  check(_o, err) {
    err?.extend(null, "never", typeof _o);
    return false;
  }
}
var $never = new $Never;
var $$never = $constructedBy($Never);

class $Object extends Schema {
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

class $Record extends Schema {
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

class $Tuple extends Schema {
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

class $Array extends Schema {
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

class $InstanceOf extends Schema {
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
var $$schema = $instanceOf(Schema);

class $Lambda extends Schema {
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

class $Intersection extends Schema {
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

class $Union extends Schema {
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
var _random = match($any).if($$number, (_o, gen) => int53(gen, MIN_SAFE_INTEGER, MAX_SAFE_INTEGER)).if($$string, (_o, gen) => word(gen)).if($$boolean, (_o, gen) => bool(gen)).if($$bigint, (_o, gen) => BigInt(int53(gen, MIN_SAFE_INTEGER, MAX_SAFE_INTEGER))).if($$union, (o, gen) => random(gen, oneOf(gen, o.shape))).if($$object, (o, gen) => {
  const res = {};
  for (const k in o.shape) {
    let prop = o.shape[k];
    if ($$optional.check(prop)) {
      if (bool(gen)) {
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
var mapToStyleString = (m) => map(m, (value, key) => `${key}:${value};`).join("");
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
var warn = (...args) => {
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
  warn("Invalid access: Add Yjs type to a document before reading data.");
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
                  if (!isEmpty(attributes)) {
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
  if (!/^---\r?\n/.test(text))
    return 0;
  const close = /\r?\n---[ \t]*(\r?\n|$)/g;
  close.lastIndex = 3;
  const m = close.exec(text);
  return m ? m.index + m[0].length : null;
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
  return wholeLines ? changes.map((c) => toWholeLines(from, c)) : changes;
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
var CLOSE = /^(?:---|\.\.\.)[ \t]*$/;
var ITEM = /^([ \t]*-)(?:([ \t]+)(.*))?$/;
var WIKI = /^\[\[[^[\]]*\]\]$/;
var NUMBER2 = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/;
var SPECIAL_WORD = /^(?:true|false|null|~)$/i;
function editProperties(text, edits) {
  const bom = text.startsWith("\uFEFF") ? 1 : 0;
  const lines = splitLines2(text, bom);
  const eol = lines[0]?.text.endsWith("\r") || /\r\n/.test(text.slice(0, 2000)) ? `\r
` : `
`;
  const plain = (l) => l.text.replace(/\r$/, "");
  const opens = lines.length > 0 && plain(lines[0]).trimEnd() === "---";
  let close = -1;
  if (opens) {
    for (let i = 1;i < lines.length; i++)
      if (CLOSE.test(plain(lines[i]))) {
        close = i;
        break;
      }
    if (close < 0)
      return "unreadable";
  }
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
  return out.sort((a, b) => b.at - a.at);
}
function splitLines2(text, from) {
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
  const risky = s === "" || s !== s.trim() || /[\u0000-\u001f\u007f]/.test(s) || /^[-?:,[\]{}#&*!|>'"%@`]/.test(s) || /:[ \t]|:$|[ \t]#/.test(s) || SPECIAL_WORD.test(s) || NUMBER2.test(s) || inFlow && /[,[\]{}]/.test(s);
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
var boxTypes = ["rectangle", "ellipse", "diamond", "frame", "text", "image", "icon", "chart", "plot", "embed", "pdf", "quote"];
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
  if (el.type === "line" || el.type === "arrow" || el.type === "stroke") {
    if (!Array.isArray(el.points) || el.points.some((p) => !Array.isArray(p) || p.some((n) => typeof n !== "number")))
      return false;
  }
  return true;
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
  const m = /^---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(text);
  return m ? m[0].length : 0;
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
  holdNew(fileId, scope) {
    if (this.hold && scope === "vault")
      this.sql.run("UPDATE files SET wait_device = ?, wait_mark = ? WHERE file_id = ?", this.hold.device, this.hold.mark, fileId);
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
  put(reader, op, facts) {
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
      this.sql.run("INSERT INTO files (file_id, path, scope, owner, kind, version, hash, size, mtime, path_key, content_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)", fileId, op.path, scope, reader.person, "blob", version, op.hash, op.size, op.mtime, key);
      if (facts)
        this.sql.run("UPDATE files SET facts = ? WHERE file_id = ?", facts.facts, fileId);
      this.recordVersion(fileId, version, op, reader.person);
      this.holdNew(fileId, scope);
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
      this.sql.run("UPDATE files SET version = ?, content_version = ?, hash = ?, size = ?, mtime = ? WHERE file_id = ?", version, version, op.hash, op.size, op.mtime, fileId);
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
    this.holdNew(fileId, scope);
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
    return factsOf2(path, textOf(doc).toString(), true);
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
    let changed = false;
    const mark = () => changed = true;
    entry.doc.on("update", mark);
    try {
      applyUpdate(entry.doc, update, "remote");
    } catch {
      this.forget(fileId);
      throw new SyncError("bad-request");
    } finally {
      entry.doc.off("update", mark);
    }
    if (!changed)
      return null;
    try {
      options.check?.(textOf(entry.doc).toString());
      if (this.store(fileId, update, true))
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
    return { facts: textChanged && options.facts !== false ? factsOf2(path, text, wasPrivate) : null, textChanged, before: textBefore, after: text };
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
function factsOf2(path, text, fallback) {
  const result = readFacts(path, text);
  if (!result.ok)
    return { private: fallback, facts: JSON.stringify({ error: result.error.error }) };
  return { private: isPrivate(result.value.properties), facts: JSON.stringify(result.value) };
}

// src/core/segments.ts
class NoteSegments {
  sql;
  notes;
  constructor(sql, notes) {
    this.sql = sql;
    this.notes = notes;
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
  apply(key, update, path, wasPrivate) {
    const fileId = fileOfKey(key);
    const layout = this.layout(fileId);
    const at = layout.keys.indexOf(key);
    if (at < 0)
      throw new SyncError("old-epoch");
    if (layout.keys.length === 1 && key === fileId) {
      const r = this.notes.apply(key, update, path, wasPrivate, { check: (t) => this.cap(t) });
      return r && { facts: r.facts, before: r.before, after: r.after };
    }
    const r = this.notes.apply(key, update, path, wasPrivate, { facts: false, check: (t) => this.cap(t) });
    if (!r)
      return null;
    return { facts: r.textChanged ? this.readFrom(fileId, path, at, wasPrivate) : null, before: r.before, after: r.after };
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
    for (const k of current.keys.slice(at, at + count)) {
      this.notes.remove(k);
      this.sql.run("DELETE FROM seg_facts WHERE seg_key = ?", k);
    }
    return { layout, facts: keys.length === 1 && keys[0] === fileId ? factsOf2(path, this.notes.text(fileId), wasPrivate) : this.readFrom(fileId, path, at, wasPrivate) };
  }
  forget(fileId) {
    for (const k of this.layout(fileId).keys)
      this.notes.forget(k);
  }
  readFrom(fileId, path, from, wasPrivate) {
    const keys = this.layout(fileId).keys;
    const stored = new Map(this.sql.all("SELECT * FROM seg_facts WHERE file_id = ?", fileId).map((r) => [r.seg_key, { key: r.seg_key, start: JSON.parse(r.start_state), end: JSON.parse(r.end_state), facts: JSON.parse(r.facts) }]));
    let start = from === 0 ? START : stored.get(keys[from - 1])?.end ?? START;
    for (let i = from;i < keys.length; i++) {
      const before = stored.get(keys[i]);
      if (i > from && before && JSON.stringify(before.start) === JSON.stringify(start))
        break;
      const reader = createFactsReader(path, start);
      reader.push(this.notes.text(keys[i]));
      const { facts, endState } = reader.end(i === keys.length - 1);
      const seg = { key: keys[i], start, end: endState, facts: facts.ok ? facts.value : { error: facts.error.error } };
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
  const bad = all.find((f) => ("error" in f));
  if (bad)
    return { private: wasPrivate, facts: JSON.stringify({ error: bad.error }) };
  const ok = all;
  const uniq = (xs) => [...new Set(xs)];
  const facts = {
    properties: ok[0].properties,
    tags: uniq(ok.flatMap((f) => f.tags)),
    links: uniq(ok.flatMap((f) => f.links)),
    embeds: uniq(ok.flatMap((f) => f.embeds)),
    hasCode: ok.some((f) => f.hasCode)
  };
  return { private: isPrivate(facts.properties), facts: JSON.stringify(facts) };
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
  let fm = 0;
  if (first && text.startsWith("---")) {
    const m = /\r?\n---[ \t]*(\r?\n|$)/g;
    m.lastIndex = 3;
    const r = m.exec(text);
    fm = r ? r.index + r[0].length : 0;
  }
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
var INVITE_ID = "i";
var CALENDAR_FOLDER = "Calendar";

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
  invite(reader, kind, admin = false, folders, forPerson, vaultName) {
    if (kind === "person" && !reader.admin)
      throw new SyncError("forbidden");
    const scope = kind === "widget" ? widgetFolders(folders) : null;
    if (kind === "widget" && !scope)
      throw new SyncError("bad-request");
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
    this.sql.run("INSERT INTO invites (code, kind, person_id, admin, created_by, expires, created, folders, vault_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", code, kind, personId, kind === "person" && admin && reader.admin ? 1 : 0, reader.person, this.now() + (kind === "person" ? LIMITS.personInviteMs : LIMITS.inviteMs), this.now(), scope ? JSON.stringify(scope) : null, vaultName?.trim() || null);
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
  seen(deviceId, build) {
    const now = this.now();
    this.sql.run("UPDATE devices SET last_seen = ? WHERE device_id = ? AND (last_seen IS NULL OR last_seen < ?)", now, deviceId, now - 60000);
    this.sql.run("UPDATE devices SET build = ? WHERE device_id = ? AND build IS NOT ?", build, deviceId, build);
  }
  setColor(personId, color) {
    const lower = color.toLowerCase();
    this.sql.run("UPDATE people SET color = ? WHERE person_id = ? AND color IS NOT ?", lower, personId, lower);
  }
  builds(personIds, path, min, companion) {
    const people = new Set(personIds);
    const rows = this.sql.all("SELECT d.person_id, d.build, d.kind, d.folders FROM devices d JOIN people p ON p.person_id = d.person_id WHERE d.revoked = 0 AND p.removed = 0");
    const result = { devices: 0, behind: 0 };
    for (const d of rows) {
      if (!people.has(d.person_id))
        continue;
      let oldest = min;
      if (d.kind === "widget") {
        if (!companion)
          continue;
        if (!inFolders(path, d.folders ? JSON.parse(d.folders) : []))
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
    return this.sql.all("SELECT id, kind, device_id, device_name, at, by_person FROM notices WHERE person_id = ? AND id > ? AND device_id != ? ORDER BY id LIMIT 50", personId, seen, deviceId).map((r) => this.notice(r));
  }
  notice(r) {
    const n = { id: r.id, kind: r.kind === "device-joined" ? "device-joined" : "recovery-used", deviceId: r.device_id, deviceName: r.device_name, at: r.at };
    if (r.by_person)
      n.by = this.person(r.by_person)?.name ?? "";
    return n;
  }
  seeNotices(deviceId, id) {
    this.sql.run("UPDATE devices SET notice_seen = MAX(notice_seen, ?) WHERE device_id = ?", id, deviceId);
  }
  lastNotice(personId) {
    const r = this.sql.all("SELECT id, kind, device_id, device_name, at, by_person FROM notices WHERE person_id = ? ORDER BY id DESC LIMIT 1", personId)[0];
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
        this.sql.run("UPDATE devices SET kind = 'widget', folders = ? WHERE device_id = ?", invite.folders, deviceId);
        return { personId, deviceId, folders: this.folders(deviceId) ?? [], personName: name };
      }
      if (phone) {
        this.sql.run("UPDATE devices SET kind = 'widget', folders = ? WHERE device_id = ?", JSON.stringify(widgetFolders([CALENDAR_FOLDER])), deviceId);
        const vaultCode = randomId(18);
        this.sql.run("INSERT INTO invites (code, kind, person_id, admin, created_by, expires, created, vault_name) VALUES (?, 'device', ?, 0, ?, ?, ?, ?)", vaultCode, personId, invite.kind === "person" ? personId : invite.created_by, this.now() + LIMITS.inviteMs, this.now(), invite.vault_name);
        return { personId, deviceId, folders: this.folders(deviceId) ?? [], personName: name, vaultCode };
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
    const device = this.sql.all("SELECT person_id, kind FROM devices WHERE device_id = ? AND public_key = ? AND revoked = 0", usedBy, publicKey)[0];
    if (!device)
      return null;
    const joined = { personId: device.person_id, deviceId: usedBy, personName: this.person(device.person_id).name };
    if (device.kind === "widget")
      joined.folders = this.folders(usedBy) ?? [];
    return joined;
  }
  findInvite(code, recoveryHash) {
    const columns = "kind, person_id, admin, expires, used, folders, created_by, vault_name, used_by";
    const plain = this.sql.all(`SELECT ${columns} FROM invites WHERE code = ? AND kind != 'recovery'`, code)[0];
    if (plain)
      return { invite: plain, code };
    if (!recoveryHash || !/^[0-9a-f]{64}$/.test(recoveryHash))
      return null;
    const key = RECOVERY + recoveryHash;
    const recovery = this.sql.all(`SELECT ${columns} FROM invites WHERE code = ? AND kind = 'recovery'`, key)[0];
    return recovery ? { invite: recovery, code: key } : null;
  }
  folders(deviceId) {
    const raw = this.sql.all("SELECT kind, folders FROM devices WHERE device_id = ?", deviceId)[0];
    if (!raw || raw.kind !== "widget")
      return null;
    return raw.folders ? JSON.parse(raw.folders) : [];
  }
  setFolders(reader, deviceId, folders) {
    const device = this.device(deviceId);
    if (!device || device.revoked)
      throw new SyncError("not-found");
    if (device.person_id !== reader.person && !reader.admin)
      throw new SyncError("forbidden");
    if (!this.limited(deviceId))
      throw new SyncError("bad-request");
    const scope = widgetFolders(folders);
    if (!scope)
      throw new SyncError("bad-request");
    this.sql.run("UPDATE devices SET folders = ? WHERE device_id = ?", JSON.stringify(scope), deviceId);
    return scope;
  }
  limited(deviceId) {
    return this.sql.all("SELECT kind FROM devices WHERE device_id = ?", deviceId)[0]?.kind === "widget";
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
        const folders = this.folders(d.device_id);
        const device = { deviceId: d.device_id, personId: d.person_id, name: d.name, revoked: !!d.revoked, kind: folders ? "widget" : "full" };
        if (folders)
          device.folders = folders;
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
function widgetFolders(folders) {
  if (!folders?.length)
    return null;
  const clean = folders.map((f) => f.trim().replace(/^\/+|\/+$/g, ""));
  if (clean.some((f) => !f || f.split("/").some((p) => !p || p.startsWith("."))))
    return null;
  const all = [CALENDAR_FOLDER, ...clean];
  return all.filter((f, i) => all.findIndex((g) => g.toLowerCase() === f.toLowerCase()) === i);
}
var inFolders = (path, folders) => folders.some((f) => path.toLowerCase().startsWith(f.toLowerCase() + "/"));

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
  const shared = Math.min(a.keys.length, b.keys.length);
  for (let i = 0;i < shared; i++)
    if (a.keys[i] !== b.keys[i])
      return a.keys[i] < b.keys[i] ? -1 : 1;
  return a.keys.length - b.keys.length;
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
    const tightened = [];
    for (const person of this.people.others(row.owner)) {
      const prev = this.row(fileId, person);
      const target = this.target(person, row, prev?.level ?? null);
      if (!prev) {
        if (this.heldBack(fileId)) {
          this.write(fileId, person, "hidden", null, null, 1);
          continue;
        }
        if (created)
          this.write(fileId, person, "hidden", target === "hidden" ? null : target, target === "hidden" ? null : this.now() + LIMITS.holdMs, 0);
        else if (target !== "hidden" && this.waiting(fileId)) {
          this.write(fileId, person, "hidden", target, this.now() + LIMITS.holdMs, 0);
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
        this.write(fileId, person, prev.level, target, this.now() + LIMITS.loosenQuietMs, 0);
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
      const holdEnds = row.created + LIMITS.holdMs;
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
    for (const { file_id } of this.sql.all("SELECT file_id FROM files WHERE wait_device = ? AND wait_mark <= ?", device, mark)) {
      this.sql.run("UPDATE files SET wait_device = NULL, wait_mark = NULL, created = ? WHERE file_id = ?", now, file_id);
      this.sql.run("UPDATE access SET loosen_at = ? WHERE file_id = ? AND pending IS NOT NULL AND loosen_at IS NULL", now + LIMITS.holdMs, file_id);
    }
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
    return row.created + LIMITS.holdMs > this.now() || !!row.wait_device;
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
    if (done.has(n))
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
var WAKE_GAP_MS = 7500;
var COMMAND_KEEP_MS = 7 * 86400000;
var FIND_MAX = 200;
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
    this.segments = new NoteSegments(sql, this.notes);
    this.history = new NoteHistory(sql, now);
    this.sharing = new Sharing(sql, this.files, this.people, this.configDir, now);
    this.files.sharing = this.sharing;
    this.subs = new Subscriptions(sql, {
      level: (person, row, device) => {
        const reader = this.people.readerFor(person);
        if (!reader)
          return "hidden";
        const folders = this.people.folders(device);
        if (folders && !inFolders(row.path, folders))
          return "hidden";
        return this.sharing.level(reader, row);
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
  }
  tick() {
    if (this.sharing.tick() > 0) {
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
    const due = [this.sharing.nextDue(), this.subs.nextDue(), wake, this.gcAt(), logDue].filter((t) => t !== null);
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
      this.noteFactsChanged(reader, row, r.facts);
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
    const reader = this.people.authorize(p);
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
  fileBuilds(p, fileId, min, companion) {
    const reader = this.people.authorize(p);
    const row = getFile(this.sql, fileId);
    if (!row || row.deleted || this.sharing.level(reader, row) === "hidden")
      throw new SyncError("not-found");
    return this.people.builds(this.sharing.readers(row), row.path, min, companion);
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
    const folders = this.people.folders(p.device);
    if (cmd.t === "add-note")
      return this.addNote(p, reader, folders, cmd);
    if (cmd.t === "ink")
      return this.ink(p, reader, folders, cmd);
    this.editableByWidget(reader, folders, cmd.fileId);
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
  editableByWidget(reader, folders, fileId) {
    if (this.readable(reader, fileId) !== "edit")
      throw new SyncError("forbidden");
    const row = getFile(this.sql, fileId);
    if (folders && !inFolders(row.path, folders))
      throw new SyncError("not-found");
    return row;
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
  addNote(p, reader, folders, cmd) {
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
    if (folders && !inFolders(path, folders))
      throw new SyncError("forbidden");
    const doc = new Doc;
    textOf(doc).insert(0, noteText(properties, cmd.body ?? ""));
    const [result] = this.commit(p, [{ op: "note", path, update: toBase64(encodeStateAsUpdate(doc)), mtime: this.now() }]);
    doc.destroy();
    if (!result.ok)
      throw new SyncError(result.code);
    return { fileId: result.fileId, path };
  }
  ink(p, reader, folders, cmd) {
    const strokes = cmd.add ?? [];
    if (!strokes.every((s) => isElement(s) && s.type === "stroke"))
      throw new SyncError("bad-request");
    const path = widgetInkPath(this.inkFolder(reader), cmd.day);
    if (!path)
      throw new SyncError("bad-request");
    if (!mayWritePath(reader, path, this.configDir))
      throw new SyncError("forbidden");
    if (folders && !inFolders(path, folders))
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
  findNotes(p, q) {
    const reader = this.people.authorize(p);
    const folders = this.people.folders(p.device);
    const wanted = q.trim().toLowerCase();
    const notes = [];
    const rows = this.sql.all("SELECT * FROM files WHERE deleted = 0 AND kind = 'note' ORDER BY lower(path)");
    for (const row of rows) {
      if (folders && !inFolders(row.path, folders))
        continue;
      if (this.sharing.level(reader, row) === "hidden")
        continue;
      const path = this.files.shownPath(reader, row);
      if (wanted && !path.toLowerCase().includes(wanted))
        continue;
      if (notes.length === FIND_MAX)
        return { notes, more: true };
      notes.push({ fileId: row.file_id, path, basename: path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/i, "") });
    }
    return { notes, more: false };
  }
  setWidgetFolders(p, deviceId, folders) {
    const stored = this.people.setFolders(this.people.authorize(p), deviceId, folders);
    this.subs.recheckDevice(deviceId);
    this.deliverSubs();
    return { folders: stored };
  }
  device(p) {
    this.people.authorize(p);
    const d = this.people.device(p.device);
    const folders = this.people.folders(p.device);
    const personName = this.people.person(d.person_id)?.name ?? "";
    return { deviceId: d.device_id, personId: d.person_id, personName, name: d.name, kind: folders ? "widget" : "full", folders };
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
  invite(p, kind, admin, folders, personId, vaultName) {
    return this.people.invite(this.people.authorize(p), kind, admin, folders, personId, vaultName);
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
  joinFolders(code, nested) {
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
    const keptKey = `${tree ? "tree" : "top"} ${code}`;
    const kept = this.joinFoldersKept.get(keptKey);
    if (kept)
      return kept.answer;
    const seen = info.kind === "person" ? this.sharing.newcomerLevels().filter((x) => x.level !== "hidden" && !this.sharing.newFileHeld(x.row)).map((x) => x.row).filter((row) => this.sharing.level(makerReader, row) !== "hidden") : this.sql.all("SELECT * FROM files WHERE deleted = 0 AND (scope = 'vault' OR owner = ?)", makerReader.person).filter((row) => this.sharing.level(makerReader, row) !== "hidden");
    const answer = { folders: tree ? nestedFolders(seen) : topFolders(seen) };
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
  commit(p, ops, facts = [], marker = 0) {
    const reader = this.people.authorize(p);
    const hold = marker > this.appliedMark(p.device) ? { device: p.device, mark: marker } : null;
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
      this.noteFactsChanged(reader, row, r.facts);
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
  noteFactsChanged(reader, row, facts) {
    if (facts.facts === row.facts)
      return;
    this.sql.run("UPDATE files SET facts = ? WHERE file_id = ?", facts.facts, row.file_id);
    const embedsBefore = embedsOf(row.facts ?? "{}");
    this.sharing.recompute(row.file_id, reader.person);
    const embeds = embedsOf(facts.facts);
    if (embeds.join(`
`) !== embedsBefore.join(`
`))
      this.sharing.setEmbeds(row.file_id, embeds, reader.person);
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
      conn.send(JSON.stringify({ t: "error", code, ...file ? { file } : {} }));
    }
    this.deliverSubs();
  }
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
    const level = this.readable(reader, msg.file);
    const layout = this.segments.layout(msg.file);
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
    this.readable(reader, fileId);
    const row = getFile(this.sql, fileId);
    const out = encodeFrame(frame);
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
    if (level !== "edit")
      throw new SyncError("forbidden");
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
          const applied = this.segments.apply(key, update, row.path, false);
          if (!applied)
            continue;
          changed.push([key, update]);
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
          this.noteFactsChanged(reader, row, facts);
        for (const [key] of changed) {
          const near = this.segments.splitIfNear(key, row.path, false);
          if (near) {
            this.noteFactsChanged(reader, getFile(this.sql, fileId), near.facts);
            split = near.layout;
            break;
          }
        }
        logged = this.logNote(fileId, row.path);
        return true;
      });
    } catch (e) {
      if (parts.length > 1)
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
    const wait = this.options.noteLogMs ?? LIMITS.noteLogMs;
    const last = this.sql.all("SELECT at FROM log WHERE file_id = ? AND action = 'note' AND person IS NULL ORDER BY seq DESC LIMIT 1", fileId)[0]?.at;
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
    return json({ code: await call("invite", p, req.kind, req.admin, req.folders, req.personId, req.vaultName) });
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
    return json({ results: await call("commit", p, req.ops, facts, req.marker ?? 0) });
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
    return json(await call("subscribe", p, req.sub));
  }
  const sub = /^subscriptions\/([A-Za-z0-9_-]{1,64})$/.exec(rest);
  if (sub && method === "GET") {
    const since = url.searchParams.get("since");
    const sinceVersion = since !== null && /^\d{1,12}$/.test(since) ? Number(since) : undefined;
    return json(await call("subscription", p, sub[1], url.searchParams.get("cursor") ?? "", sinceVersion));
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
    if (q.length > 200)
      return fail("bad-request");
    return json(await call("findNotes", p, q));
  }
  if (method === "POST" && rest === "devices/folders") {
    const req = await body(WidgetFoldersRequest);
    return json(await call("setWidgetFolders", p, req.deviceId, req.folders));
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
  if (!facts.ok)
    return { private: true, facts: JSON.stringify({ error: facts.error.error }) };
  return { private: isPrivate(facts.value.properties), facts: JSON.stringify(facts.value) };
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
    const nested = new URL(request.url).searchParams.get("nested") === "1";
    const reply = await vault.call("joinFolders", [code, nested]);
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
  "setWidgetFolders",
  "device",
  "unpair",
  "reportReminders",
  "reminderStatus"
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
  "reportReminders"
]);
function callCore(core, method, args) {
  if (!RPC_METHODS.includes(method))
    return { ok: false, code: "bad-request" };
  try {
    core.meter.request();
    core.tick();
    if (!OPEN.has(method) && !WIDGET.has(method))
      core.requireFull(args[0]);
    const vault = args[0]?.vault;
    if (typeof vault === "string")
      core.rememberVault(vault);
    const fn = core[method];
    return { ok: true, value: fn.apply(core, args) ?? null };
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
