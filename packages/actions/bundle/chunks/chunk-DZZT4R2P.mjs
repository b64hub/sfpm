import {createRequire as ___createRequire} from 'node:module';
import {fileURLToPath as ___fileURLToPath} from 'node:url';
import {dirname as ___dirname_fn} from 'node:path';
const require = ___createRequire(import.meta.url);
const __filename = ___fileURLToPath(import.meta.url);
const __dirname = ___dirname_fn(__filename);
process.env.SF_DISABLE_LOG_FILE ??= 'true';
import {
  DiagConsoleLogger,
  DiagLogLevel,
  INVALID_SPAN_CONTEXT,
  ROOT_CONTEXT,
  SamplingDecision,
  SeverityNumber,
  SpanKind,
  SpanStatusCode,
  TraceFlags,
  ValueType,
  baggageEntryMetadataFromString,
  context,
  createContextKey,
  createNoopLogger,
  createNoopMeter,
  diag,
  isSpanContextValid,
  isValidSpanId,
  isValidTraceId,
  logs,
  metrics,
  propagation,
  trace
} from "./chunk-SZNJWE6U.mjs";

// ../../node_modules/.pnpm/@opentelemetry+exporter-trace-otlp-http@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-trace-otlp-http/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_SPAN_EXPORTER = "otlp_http_span_exporter";

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/OTLPExporterBase.mjs
var OTLPExporterBase = class {
  _delegate;
  constructor(delegate) {
    this._delegate = delegate;
  }
  /**
  * Export items.
  * @param items
  * @param resultCallback
  */
  export(items, resultCallback) {
    this._delegate.export(items, resultCallback);
  }
  forceFlush() {
    return this._delegate.forceFlush();
  }
  shutdown() {
    return this._delegate.shutdown();
  }
  setMetrics(metrics2) {
    this._delegate.setMetrics(metrics2);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/types.mjs
var OTLPExporterError = class extends Error {
  code;
  name = "OTLPExporterError";
  data;
  constructor(message, code, data) {
    super(message);
    this.data = data;
    this.code = code;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/configuration/shared-configuration.mjs
function validateTimeoutMillis(timeoutMillis) {
  if (Number.isFinite(timeoutMillis) && timeoutMillis > 0) return timeoutMillis;
  throw new Error(`Configuration: timeoutMillis is invalid, expected number greater than 0 (actual: '${timeoutMillis}')`);
}
function wrapStaticHeadersInFunction(headers) {
  if (headers == null) return;
  return async () => headers;
}
function mergeOtlpSharedConfigurationWithDefaults(userProvidedConfiguration, fallbackConfiguration, defaultConfiguration) {
  return {
    timeoutMillis: validateTimeoutMillis(userProvidedConfiguration.timeoutMillis ?? fallbackConfiguration.timeoutMillis ?? defaultConfiguration.timeoutMillis),
    concurrencyLimit: userProvidedConfiguration.concurrencyLimit ?? fallbackConfiguration.concurrencyLimit ?? defaultConfiguration.concurrencyLimit,
    compression: userProvidedConfiguration.compression ?? fallbackConfiguration.compression ?? defaultConfiguration.compression
  };
}
function getSharedConfigurationDefaults() {
  return {
    timeoutMillis: 1e4,
    concurrencyLimit: 30,
    compression: "none"
  };
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/bounded-queue-export-promise-handler.mjs
var BoundedQueueExportPromiseHandler = class {
  _concurrencyLimit;
  _sendingPromises = [];
  /**
  * @param concurrencyLimit maximum promises allowed in a queue at the same time.
  */
  constructor(concurrencyLimit) {
    this._concurrencyLimit = concurrencyLimit;
  }
  pushPromise(promise) {
    if (this.hasReachedLimit()) throw new Error("Concurrency Limit reached");
    this._sendingPromises.push(promise);
    const popPromise = () => {
      const index = this._sendingPromises.indexOf(promise);
      this._sendingPromises.splice(index, 1);
    };
    promise.then(popPromise, popPromise);
  }
  hasReachedLimit() {
    return this._sendingPromises.length >= this._concurrencyLimit;
  }
  async awaitAll() {
    await Promise.all(this._sendingPromises);
  }
};
function createBoundedQueueExportPromiseHandler(options) {
  return new BoundedQueueExportPromiseHandler(options.concurrencyLimit);
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/logging-response-handler.mjs
function isPartialSuccessResponse(response) {
  return Object.prototype.hasOwnProperty.call(response, "partialSuccess");
}
function createLoggingPartialSuccessResponseHandler() {
  return { handleResponse(response) {
    if (response == null || !isPartialSuccessResponse(response) || response.partialSuccess == null || Object.keys(response.partialSuccess).length === 0) return;
    diag.warn("Received Partial Success response:", JSON.stringify(response.partialSuccess));
  } };
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/trace/suppress-tracing.mjs
var SUPPRESS_TRACING_KEY = createContextKey("OpenTelemetry SDK Context Key SUPPRESS_TRACING");
function suppressTracing(context2) {
  return context2.setValue(SUPPRESS_TRACING_KEY, true);
}
function isTracingSuppressed(context2) {
  return context2.getValue(SUPPRESS_TRACING_KEY) === true;
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/baggage/constants.mjs
var BAGGAGE_HEADER = "baggage";
var BAGGAGE_MAX_PER_NAME_VALUE_PAIRS = 4096;

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/baggage/utils.mjs
function serializeKeyPairs(keyPairs) {
  return keyPairs.reduce((hValue, current) => {
    const value = `${hValue}${hValue !== "" ? "," : ""}${current}`;
    return value.length > 8192 ? hValue : value;
  }, "");
}
function getKeyPairs(baggage) {
  return baggage.getAllEntries().map(([key, value]) => {
    let entry = `${encodeURIComponent(key)}=${encodeURIComponent(value.value)}`;
    if (value.metadata !== void 0) entry += ";" + value.metadata.toString();
    return entry;
  });
}
function parsePairKeyValue(entry) {
  if (!entry) return;
  const metadataSeparatorIndex = entry.indexOf(";");
  const keyPairPart = metadataSeparatorIndex === -1 ? entry : entry.substring(0, metadataSeparatorIndex);
  const separatorIndex = keyPairPart.indexOf("=");
  if (separatorIndex <= 0) return;
  const rawKey = keyPairPart.substring(0, separatorIndex).trim();
  const rawValue = keyPairPart.substring(separatorIndex + 1).trim();
  if (!rawKey || !rawValue) return;
  let key;
  let value;
  try {
    key = decodeURIComponent(rawKey);
    value = decodeURIComponent(rawValue);
  } catch {
    return;
  }
  let metadata;
  if (metadataSeparatorIndex !== -1 && metadataSeparatorIndex < entry.length - 1) {
    const metadataString = entry.substring(metadataSeparatorIndex + 1);
    metadata = baggageEntryMetadataFromString(metadataString);
  }
  return {
    key,
    value,
    metadata
  };
}
function parseBaggageHeaderString(value, baggage, count, totalSize) {
  let start = 0;
  while (start < value.length && count < 180) {
    const end = value.indexOf(",", start);
    const entryEnd = end === -1 ? value.length : end;
    const entryLength = entryEnd - start;
    if (entryLength <= 4096) {
      const keyPair = parsePairKeyValue(value.substring(start, entryEnd));
      if (keyPair) {
        const entrySize = (count === 0 ? 0 : 1) + entryLength;
        if (totalSize + entrySize > 8192) break;
        baggage[keyPair.key] = keyPair.metadata ? {
          value: keyPair.value,
          metadata: keyPair.metadata
        } : { value: keyPair.value };
        count++;
        totalSize += entrySize;
      }
    }
    if (end === -1) break;
    start = end + 1;
  }
  return [count, totalSize];
}
function parseKeyPairsIntoRecord(value) {
  const result = {};
  if (typeof value === "string" && value.length > 0) value.split(",").forEach((entry) => {
    const keyPair = parsePairKeyValue(entry);
    if (keyPair !== void 0 && keyPair.value.length > 0) result[keyPair.key] = keyPair.value;
  });
  return result;
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/baggage/propagation/W3CBaggagePropagator.mjs
var W3CBaggagePropagator = class {
  inject(context2, carrier, setter) {
    const baggage = propagation.getBaggage(context2);
    if (!baggage || isTracingSuppressed(context2)) return;
    const keyPairs = getKeyPairs(baggage).filter((pair) => {
      return pair.length <= BAGGAGE_MAX_PER_NAME_VALUE_PAIRS;
    }).slice(0, 180);
    const headerValue = serializeKeyPairs(keyPairs);
    if (headerValue.length > 0) setter.set(carrier, BAGGAGE_HEADER, headerValue);
  }
  extract(context2, carrier, getter) {
    const headerValue = getter.get(carrier, BAGGAGE_HEADER);
    if (!headerValue) return context2;
    const baggage = {};
    let count = 0;
    let totalSize = 0;
    if (Array.isArray(headerValue)) for (let i = 0; i < headerValue.length; i++) [count, totalSize] = parseBaggageHeaderString(headerValue[i], baggage, count, totalSize);
    else [count] = parseBaggageHeaderString(headerValue, baggage, count, totalSize);
    if (count === 0) return context2;
    return propagation.setBaggage(context2, propagation.createBaggage(baggage));
  }
  fields() {
    return [BAGGAGE_HEADER];
  }
};

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/common/attributes.mjs
var AddAttributeDecision = /* @__PURE__ */ (function(AddAttributeDecision2) {
  AddAttributeDecision2[AddAttributeDecision2["DROP_UNDEFINED"] = 0] = "DROP_UNDEFINED";
  AddAttributeDecision2[AddAttributeDecision2["DROP_INVALID"] = 1] = "DROP_INVALID";
  AddAttributeDecision2[AddAttributeDecision2["DROP_LIMIT_REACHED"] = 2] = "DROP_LIMIT_REACHED";
  AddAttributeDecision2[AddAttributeDecision2["ADD_NEW"] = 3] = "ADD_NEW";
  AddAttributeDecision2[AddAttributeDecision2["ADD_OVERWRITE_EXISTING"] = 4] = "ADD_OVERWRITE_EXISTING";
  return AddAttributeDecision2;
})({});
function maybeAddAttribute(opts) {
  return maybeAddAttributeInternal(opts, isAnyValue);
}
function maybeAddAttributeInternal(opts, isValidValue) {
  if (opts.value === void 0) return 0;
  if (opts.key.length === 0) {
    diag.warn(`Invalid attribute key: ${opts.key}`);
    return 1;
  }
  const isNewKey = !Object.hasOwn(opts.attributes, opts.key);
  if (isNewKey && opts.currentAttributesCount >= opts.limits.attributeCountLimit) return 2;
  if (!isValidValue(opts.value)) {
    diag.warn(`Invalid attribute value set for key: ${opts.key}`);
    return 1;
  }
  let attributeValueLengthLimit = opts.limits.attributeValueLengthLimit;
  if (attributeValueLengthLimit <= 0) {
    diag.warn(`Invalid attributeValueLengthLimit: must be positive, got ${attributeValueLengthLimit} (ignoring)`);
    attributeValueLengthLimit = Infinity;
  }
  opts.attributes[opts.key] = copyAndTruncAnyValue(opts.value, attributeValueLengthLimit);
  if (isNewKey) return 3;
  return 4;
}
function cleanAttributes(inAttributes, limits) {
  return cleanAttributesInternal(inAttributes, limits, isAnyValue);
}
function cleanSimpleAttributes(inAttributes, limits) {
  return cleanAttributesInternal(inAttributes, limits, isSimpleAttributeValue);
}
function cleanAttributesInternal(inAttributes, limits, isValidValue) {
  if (typeof inAttributes !== "object" || inAttributes == null) return {};
  const attributes = {};
  let droppedAttributesCount = 0;
  let attributeValueLengthLimit = limits.attributeValueLengthLimit;
  if (attributeValueLengthLimit <= 0) {
    diag.warn(`Invalid attributeValueLengthLimit: must be positive, got ${attributeValueLengthLimit} (ignoring)`);
    attributeValueLengthLimit = Infinity;
  }
  let count = 0;
  for (const [key, val] of Object.entries(inAttributes)) {
    if (val === void 0) continue;
    if (count >= limits.attributeCountLimit) {
      droppedAttributesCount++;
      continue;
    }
    if (key.length === 0) {
      diag.warn(`Invalid attribute key: ${key}`);
      droppedAttributesCount++;
      continue;
    }
    if (!isValidValue(val)) {
      diag.warn(`Invalid attribute value set for key: ${key}`);
      droppedAttributesCount++;
      continue;
    }
    attributes[key] = copyAndTruncAnyValue(val, attributeValueLengthLimit);
    count++;
  }
  return {
    attributes,
    droppedAttributesCount
  };
}
function isAnyValue(val) {
  return isAnyValueInternal(val, /* @__PURE__ */ new WeakSet());
}
function isAnyValueInternal(val, visited) {
  switch (typeof val) {
    case "undefined":
    case "bigint":
    case "symbol":
    case "function":
      return false;
    case "string":
    case "number":
    case "boolean":
      return true;
    case "object":
      break;
    default:
      return false;
  }
  if (val === null) return true;
  if (val instanceof Uint8Array) return true;
  if (visited.has(val)) return false;
  visited.add(val);
  const isValid = isAnyValueObject(val, visited);
  visited.delete(val);
  return isValid;
}
function isAnyValueObject(val, visited) {
  if (Array.isArray(val)) {
    for (const item of val) if (item !== void 0 && !isAnyValueInternal(item, visited)) return false;
    return true;
  }
  const obj = val;
  if (obj.constructor !== Object && obj.constructor !== void 0) return false;
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (v !== void 0 && !isAnyValueInternal(v, visited)) return false;
  }
  return true;
}
function copyAndTruncAnyValue(val, limit) {
  switch (typeof val) {
    case "number":
    case "boolean":
    case "undefined":
    case "bigint":
    case "symbol":
    case "function":
      return val;
    case "string":
      if (val.length <= limit) return val;
      else return val.substring(0, limit);
    case "object":
      break;
    default:
      return val;
  }
  if (val === null) return val;
  if (val instanceof Uint8Array) {
    if (val.length <= limit) return val;
    else return val.slice(0, limit);
  }
  if (Array.isArray(val)) return val.map((elem) => copyAndTruncAnyValue(elem, limit));
  const truncObj = {};
  const obj = val;
  for (const k of Object.keys(obj)) if (obj[k] !== void 0) truncObj[k] = copyAndTruncAnyValue(obj[k], limit);
  return truncObj;
}
function isSimpleAttributeValue(val) {
  if (Array.isArray(val)) return isHomogeneousAttributeValueArray(val);
  return isValidPrimitiveAttributeValueType(typeof val);
}
function isHomogeneousAttributeValueArray(arr) {
  let type;
  for (const element of arr) {
    if (element == null) continue;
    const elementType = typeof element;
    if (elementType === type) continue;
    if (!type) {
      if (isValidPrimitiveAttributeValueType(elementType)) {
        type = elementType;
        continue;
      }
      return false;
    }
    return false;
  }
  return true;
}
function isValidPrimitiveAttributeValueType(valType) {
  switch (valType) {
    case "number":
    case "boolean":
    case "string":
      return true;
  }
  return false;
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/common/logging-error-handler.mjs
function loggingErrorHandler() {
  return (ex) => {
    diag.error(stringifyException(ex));
  };
}
function stringifyException(ex) {
  if (typeof ex === "string") return ex;
  else return JSON.stringify(flattenException(ex));
}
function flattenException(ex) {
  const result = {};
  let current = ex;
  while (current !== null) {
    Object.getOwnPropertyNames(current).forEach((propertyName) => {
      if (result[propertyName]) return;
      const value = current[propertyName];
      if (value) result[propertyName] = String(value);
    });
    current = Object.getPrototypeOf(current);
  }
  return result;
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/common/global-error-handler.mjs
var delegateHandler = loggingErrorHandler();
function globalErrorHandler(ex) {
  try {
    delegateHandler(ex);
  } catch {
  }
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/common/time.mjs
var NANOSECOND_DIGITS = 9;
var MILLISECONDS_TO_NANOSECONDS = Math.pow(10, 6);
var SECOND_TO_NANOSECONDS = Math.pow(10, NANOSECOND_DIGITS);
function millisToHrTime(epochMillis) {
  const epochSeconds = epochMillis / 1e3;
  return [Math.trunc(epochSeconds), Math.round(epochMillis % 1e3 * MILLISECONDS_TO_NANOSECONDS)];
}
function hrTime(performanceNow) {
  return addHrTimes(millisToHrTime(performance.timeOrigin), millisToHrTime(typeof performanceNow === "number" ? performanceNow : performance.now()));
}
function timeInputToHrTime(time) {
  if (isTimeInputHrTime(time)) return time;
  else if (typeof time === "number") {
    if (time < performance.timeOrigin / 2) return hrTime(time);
    else return millisToHrTime(time);
  } else if (time instanceof Date) return millisToHrTime(time.getTime());
  else throw TypeError("Invalid input type");
}
function hrTimeDuration(startTime, endTime) {
  let seconds = endTime[0] - startTime[0];
  let nanos = endTime[1] - startTime[1];
  if (nanos < 0) {
    seconds -= 1;
    nanos += SECOND_TO_NANOSECONDS;
  }
  return [seconds, nanos];
}
function hrTimeToNanoseconds(time) {
  return time[0] * SECOND_TO_NANOSECONDS + time[1];
}
function hrTimeToMicroseconds(time) {
  return time[0] * 1e6 + time[1] / 1e3;
}
function hrTimeToMilliseconds(time) {
  return time[0] * 1e3 + time[1] / 1e6;
}
function hrTimeToSeconds(time) {
  return time[0] + time[1] / SECOND_TO_NANOSECONDS;
}
function isTimeInputHrTime(value) {
  return Array.isArray(value) && value.length === 2 && typeof value[0] === "number" && typeof value[1] === "number";
}
function isTimeInput(value) {
  return isTimeInputHrTime(value) || typeof value === "number" || value instanceof Date;
}
function addHrTimes(time1, time2) {
  const out = [time1[0] + time2[0], time1[1] + time2[1]];
  if (out[1] >= SECOND_TO_NANOSECONDS) {
    out[1] -= SECOND_TO_NANOSECONDS;
    out[0] += 1;
  }
  return out;
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/ExportResult.mjs
var ExportResultCode = /* @__PURE__ */ (function(ExportResultCode2) {
  ExportResultCode2[ExportResultCode2["SUCCESS"] = 0] = "SUCCESS";
  ExportResultCode2[ExportResultCode2["FAILED"] = 1] = "FAILED";
  return ExportResultCode2;
})({});

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/propagation/composite.mjs
var CompositePropagator = class {
  _propagators;
  _fields;
  /**
  * Construct a composite propagator from a list of propagators.
  *
  * @param [config] Configuration object for composite propagator
  */
  constructor(config = {}) {
    this._propagators = config.propagators ?? [];
    const fields = /* @__PURE__ */ new Set();
    for (const propagator of this._propagators) {
      const propagatorFields = typeof propagator.fields === "function" ? propagator.fields() : [];
      for (const field of propagatorFields) fields.add(field);
    }
    this._fields = Array.from(fields);
  }
  /**
  * Run each of the configured propagators with the given context and carrier.
  * Propagators are run in the order they are configured, so if multiple
  * propagators write the same carrier key, the propagator later in the list
  * will "win".
  *
  * @param context Context to inject
  * @param carrier Carrier into which context will be injected
  */
  inject(context2, carrier, setter) {
    for (const propagator of this._propagators) try {
      propagator.inject(context2, carrier, setter);
    } catch (err) {
      diag.warn(`Failed to inject with ${propagator.constructor.name}. Err: ${err.message}`);
    }
  }
  /**
  * Run each of the configured propagators with the given context and carrier.
  * Propagators are run in the order they are configured, so if multiple
  * propagators write the same context key, the propagator later in the list
  * will "win".
  *
  * @param context Context to add values to
  * @param carrier Carrier from which to extract context
  */
  extract(context2, carrier, getter) {
    return this._propagators.reduce((ctx, propagator) => {
      try {
        return propagator.extract(ctx, carrier, getter);
      } catch (err) {
        diag.warn(`Failed to extract with ${propagator.constructor.name}. Err: ${err.message}`);
      }
      return ctx;
    }, context2);
  }
  fields() {
    return this._fields.slice();
  }
};

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/internal/validators.mjs
var VALID_KEY_CHAR_RANGE = "[_0-9a-z-*/]";
var VALID_KEY_REGEX = new RegExp(`^(?:${`[a-z]${VALID_KEY_CHAR_RANGE}{0,255}`}|${`[a-z0-9]${VALID_KEY_CHAR_RANGE}{0,240}@[a-z]${VALID_KEY_CHAR_RANGE}{0,13}`})$`);
var VALID_VALUE_BASE_REGEX = /^[ -~]{0,255}[!-~]$/;
var INVALID_VALUE_COMMA_EQUAL_REGEX = /,|=/;
function validateKey(key) {
  return VALID_KEY_REGEX.test(key);
}
function validateValue(value) {
  return VALID_VALUE_BASE_REGEX.test(value) && !INVALID_VALUE_COMMA_EQUAL_REGEX.test(value);
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/trace/TraceState.mjs
var MAX_TRACE_STATE_ITEMS = 32;
var MAX_TRACE_STATE_LEN = 512;
var LIST_MEMBERS_SEPARATOR = ",";
var LIST_MEMBER_KEY_VALUE_SPLITTER = "=";
var TraceState = class TraceState2 {
  _length;
  _rawTraceState;
  _internalState;
  constructor(rawTraceState) {
    this._rawTraceState = typeof rawTraceState === "string" ? rawTraceState : "";
    this._length = this._rawTraceState.length;
  }
  set(key, value) {
    if (!validateKey(key) || !validateValue(value)) return this;
    const currState = this._getState();
    const currValue = currState.get(key);
    let newLength = this._length;
    if (typeof currValue === "string") newLength += value.length - currValue.length;
    else {
      if (currState.size >= MAX_TRACE_STATE_ITEMS) return this;
      newLength += key.length + value.length + (currState.size > 0 ? 2 : 1);
    }
    if (newLength > MAX_TRACE_STATE_LEN) return this;
    const newState = new Map(currState);
    newState.delete(key);
    newState.set(key, value);
    return this._fromState(newState, newLength);
  }
  unset(key) {
    const currState = this._getState();
    const currValue = currState.get(key);
    if (typeof currValue !== "string") return this;
    let newLength = this._length - (key.length + currValue.length + 1);
    if (currState.size > 1) newLength = newLength - 1;
    const newState = new Map(currState);
    newState.delete(key);
    return this._fromState(newState, newLength);
  }
  get(key) {
    return this._getState().get(key);
  }
  serialize() {
    let serialized = "";
    let index = 0;
    for (const entry of this._getState()) {
      if (index > 0) serialized = LIST_MEMBERS_SEPARATOR + serialized;
      serialized = `${entry[0]}${LIST_MEMBER_KEY_VALUE_SPLITTER}${entry[1]}` + serialized;
      index++;
    }
    return serialized;
  }
  _getState() {
    if (this._internalState) return this._internalState;
    const vendorMembers = this._rawTraceState.split(LIST_MEMBERS_SEPARATOR);
    const vendorEntries = /* @__PURE__ */ new Map();
    let currentLength = 0;
    for (const member of vendorMembers) {
      const m = member.trim();
      const idx = m.indexOf(LIST_MEMBER_KEY_VALUE_SPLITTER);
      if (idx === -1) continue;
      const key = m.slice(0, idx);
      const value = m.slice(idx + 1);
      if (!validateKey(key) || !validateValue(value)) continue;
      const futureLength = currentLength + m.length + (vendorEntries.size > 0 ? 1 : 0);
      if (futureLength > MAX_TRACE_STATE_LEN) continue;
      vendorEntries.set(key, value);
      currentLength = futureLength;
      if (vendorEntries.size >= MAX_TRACE_STATE_ITEMS) break;
    }
    this._length = currentLength;
    this._internalState = new Map(Array.from(vendorEntries.entries()).reverse());
    return this._internalState;
  }
  _fromState(state, length) {
    const traceState = Object.create(TraceState2.prototype);
    traceState._internalState = state;
    traceState._length = length;
    return traceState;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/trace/W3CTraceContextPropagator.mjs
var TRACE_PARENT_HEADER = "traceparent";
var TRACE_STATE_HEADER = "tracestate";
var VERSION = "00";
var TRACE_PARENT_REGEX = new RegExp(`^\\s?((?!ff)[\\da-f]{2})-((?![0]{32})[\\da-f]{32})-((?![0]{16})[\\da-f]{16})-([\\da-f]{2})(-.*)?\\s?$`);
function parseTraceParent(traceParent) {
  const match = TRACE_PARENT_REGEX.exec(traceParent);
  if (!match) return null;
  if (match[1] === "00" && match[5]) return null;
  return {
    traceId: match[2],
    spanId: match[3],
    traceFlags: parseInt(match[4], 16)
  };
}
var W3CTraceContextPropagator = class {
  inject(context2, carrier, setter) {
    const spanContext = trace.getSpanContext(context2);
    if (!spanContext || isTracingSuppressed(context2) || !isSpanContextValid(spanContext)) return;
    const traceParent = `${VERSION}-${spanContext.traceId}-${spanContext.spanId}-0${Number(spanContext.traceFlags || TraceFlags.NONE).toString(16)}`;
    setter.set(carrier, TRACE_PARENT_HEADER, traceParent);
    if (spanContext.traceState) setter.set(carrier, TRACE_STATE_HEADER, spanContext.traceState.serialize());
  }
  extract(context2, carrier, getter) {
    const traceParentHeader = getter.get(carrier, TRACE_PARENT_HEADER);
    if (!traceParentHeader) return context2;
    const traceParent = Array.isArray(traceParentHeader) ? traceParentHeader[0] : traceParentHeader;
    if (typeof traceParent !== "string") return context2;
    const spanContext = parseTraceParent(traceParent);
    if (!spanContext) return context2;
    spanContext.isRemote = true;
    const traceStateHeader = getter.get(carrier, TRACE_STATE_HEADER);
    if (traceStateHeader) {
      const state = Array.isArray(traceStateHeader) ? traceStateHeader.join(",") : traceStateHeader;
      spanContext.traceState = new TraceState(typeof state === "string" ? state : void 0);
    }
    return trace.setSpanContext(context2, spanContext);
  }
  fields() {
    return [TRACE_PARENT_HEADER, TRACE_STATE_HEADER];
  }
};

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/utils/timeout.mjs
var TimeoutError = class TimeoutError2 extends Error {
  constructor(message) {
    super(message);
    Object.setPrototypeOf(this, TimeoutError2.prototype);
  }
};
function callWithTimeout(promise, timeout) {
  let timeoutHandle;
  const timeoutPromise = new Promise(function timeoutFunction(_resolve, reject) {
    timeoutHandle = setTimeout(function timeoutHandler() {
      reject(new TimeoutError("Operation timed out."));
    }, timeout);
  });
  return Promise.race([promise, timeoutPromise]).then((result) => {
    clearTimeout(timeoutHandle);
    return result;
  }, (reason) => {
    clearTimeout(timeoutHandle);
    throw reason;
  });
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/utils/promise.mjs
var Deferred = class {
  _promise;
  _resolve;
  _reject;
  constructor() {
    this._promise = new Promise((resolve3, reject) => {
      this._resolve = resolve3;
      this._reject = reject;
    });
  }
  get promise() {
    return this._promise;
  }
  resolve(val) {
    this._resolve(val);
  }
  reject(err) {
    this._reject(err);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/utils/callback.mjs
var BindOnceFuture = class {
  _isCalled = false;
  _deferred = new Deferred();
  _callback;
  _that;
  constructor(callback, that) {
    this._callback = callback;
    this._that = that;
  }
  get isCalled() {
    return this._isCalled;
  }
  get promise() {
    return this._deferred.promise;
  }
  call(...args) {
    if (!this._isCalled) {
      this._isCalled = true;
      try {
        Promise.resolve(this._callback.call(this._that, ...args)).then((val) => this._deferred.resolve(val), (err) => this._deferred.reject(err));
      } catch (err) {
        this._deferred.reject(err);
      }
    }
    return this._deferred.promise;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/utils/configuration.mjs
var logLevelMap = {
  ALL: DiagLogLevel.ALL,
  VERBOSE: DiagLogLevel.VERBOSE,
  DEBUG: DiagLogLevel.DEBUG,
  INFO: DiagLogLevel.INFO,
  WARN: DiagLogLevel.WARN,
  ERROR: DiagLogLevel.ERROR,
  NONE: DiagLogLevel.NONE
};
function diagLogLevelFromString(value) {
  if (value == null) return;
  const resolvedLogLevel = logLevelMap[value.toUpperCase()];
  if (resolvedLogLevel == null) {
    diag.warn(`Unknown log level "${value}", expected one of ${Object.keys(logLevelMap)}, using default`);
    return DiagLogLevel.INFO;
  }
  return resolvedLogLevel;
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/internal/exporter.mjs
function _export(exporter, arg) {
  return new Promise((resolve3) => {
    context.with(suppressTracing(context.active()), () => {
      exporter.export(arg, resolve3);
    });
  });
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/platform/node/environment.mjs
import { inspect } from "util";
function getNumberFromEnv(key) {
  const raw = process.env[key];
  if (raw == null || raw.trim() === "") return;
  const value = Number(raw);
  if (isNaN(value)) {
    diag.warn(`Unknown value ${inspect(raw)} for ${key}, expected a number, using defaults`);
    return;
  }
  return value;
}
function getStringFromEnv(key) {
  const raw = process.env[key];
  if (raw == null || raw.trim() === "") return;
  return raw;
}
function getBooleanFromEnv(key) {
  const raw = process.env[key]?.trim().toLowerCase();
  if (raw == null || raw === "") return false;
  if (raw === "true") return true;
  else if (raw === "false") return false;
  else {
    diag.warn(`Unknown value ${inspect(raw)} for ${key}, expected 'true' or 'false', falling back to 'false' (default)`);
    return false;
  }
}
function getStringListFromEnv(key) {
  return getStringFromEnv(key)?.split(",").map((v) => v.trim()).filter((s) => s !== "");
}

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/version.mjs
var VERSION2 = "3.1.1";

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/semconv.mjs
var ATTR_PROCESS_RUNTIME_NAME = "process.runtime.name";

// ../../node_modules/.pnpm/@opentelemetry+semantic-conventions@1.45.0/node_modules/@opentelemetry/semantic-conventions/dist/stable_attributes.mjs
var ATTR_ERROR_TYPE = "error.type";
var ATTR_EXCEPTION_MESSAGE = "exception.message";
var ATTR_EXCEPTION_STACKTRACE = "exception.stacktrace";
var ATTR_EXCEPTION_TYPE = "exception.type";
var ATTR_OTEL_SCOPE_NAME = "otel.scope.name";
var ATTR_OTEL_SCOPE_VERSION = "otel.scope.version";
var ATTR_SERVICE_NAME = "service.name";
var ATTR_SERVICE_VERSION = "service.version";
var ATTR_TELEMETRY_SDK_LANGUAGE = "telemetry.sdk.language";
var TELEMETRY_SDK_LANGUAGE_VALUE_NODEJS = "nodejs";
var ATTR_TELEMETRY_SDK_NAME = "telemetry.sdk.name";
var ATTR_TELEMETRY_SDK_VERSION = "telemetry.sdk.version";

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/platform/node/sdk-info.mjs
var SDK_INFO = {
  [ATTR_TELEMETRY_SDK_NAME]: "opentelemetry",
  [ATTR_PROCESS_RUNTIME_NAME]: "node",
  [ATTR_TELEMETRY_SDK_LANGUAGE]: TELEMETRY_SDK_LANGUAGE_VALUE_NODEJS,
  [ATTR_TELEMETRY_SDK_VERSION]: VERSION2
};

// ../../node_modules/.pnpm/@opentelemetry+core@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/core/dist/index.mjs
var internal = { _export };

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/otlp-export-delegate.mjs
var OTLPExportDelegate = class {
  _metrics;
  _diagLogger;
  _transport;
  _serializer;
  _responseHandler;
  _promiseQueue;
  _timeout;
  constructor(transport, serializer, responseHandler, promiseQueue, metrics2, timeout) {
    this._transport = transport;
    this._serializer = serializer;
    this._responseHandler = responseHandler;
    this._promiseQueue = promiseQueue;
    this._timeout = timeout;
    this._diagLogger = diag.createComponentLogger({ namespace: "OTLPExportDelegate" });
    this._metrics = metrics2;
  }
  export(internalRepresentation, resultCallback) {
    this._diagLogger.debug("items to be sent", internalRepresentation);
    if (this._promiseQueue.hasReachedLimit()) {
      resultCallback({
        code: ExportResultCode.FAILED,
        error: /* @__PURE__ */ new Error("Concurrent export limit reached")
      });
      return;
    }
    const serializedRequest = this._serializer.serializeRequest(internalRepresentation);
    if (serializedRequest == null) {
      resultCallback({
        code: ExportResultCode.FAILED,
        error: /* @__PURE__ */ new Error("Nothing to send")
      });
      return;
    }
    const finishExport = this._metrics.startExport(internalRepresentation);
    this._promiseQueue.pushPromise(this._transport.send(serializedRequest, this._timeout).then((response) => {
      if (response.status === "success") {
        finishExport(void 0);
        if (response.data != null) try {
          this._responseHandler.handleResponse(this._serializer.deserializeResponse(response.data));
        } catch (e) {
          this._diagLogger.warn("Export succeeded but could not deserialize response - is the response specification compliant?", e, response.data);
        }
        resultCallback({ code: ExportResultCode.SUCCESS });
        return;
      } else if (response.status === "failure" && response.error) {
        finishExport(response.error);
        resultCallback({
          code: ExportResultCode.FAILED,
          error: response.error
        });
        return;
      } else if (response.status === "retryable") {
        finishExport("export_max_retries");
        resultCallback({
          code: ExportResultCode.FAILED,
          error: response.error ?? new OTLPExporterError("Export failed with retryable status")
        });
      } else {
        finishExport("export_failed");
        resultCallback({
          code: ExportResultCode.FAILED,
          error: new OTLPExporterError("Export failed with unknown error")
        });
      }
    }, (reason) => {
      finishExport(reason);
      resultCallback({
        code: ExportResultCode.FAILED,
        error: reason
      });
    }));
  }
  forceFlush() {
    return this._promiseQueue.awaitAll();
  }
  setMetrics(metrics2) {
    this._metrics = metrics2;
  }
  async shutdown() {
    this._diagLogger.debug("shutdown started");
    await this.forceFlush();
    this._transport.shutdown();
  }
};
function createOtlpExportDelegate(components, settings) {
  return new OTLPExportDelegate(components.transport, components.serializer, createLoggingPartialSuccessResponseHandler(), components.promiseHandler, components.metrics, settings.timeout);
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/otlp-network-export-delegate.mjs
function createOtlpNetworkExportDelegate(options, serializer, metrics2, transport) {
  return createOtlpExportDelegate({
    transport,
    serializer,
    promiseHandler: createBoundedQueueExportPromiseHandler(options),
    metrics: metrics2
  }, { timeout: options.timeoutMillis });
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/semconv.mjs
var ATTR_HTTP_RESPONSE_STATUS_CODE2 = "http.response.status_code";
var ATTR_OTEL_COMPONENT_NAME = "otel.component.name";
var ATTR_OTEL_COMPONENT_TYPE = "otel.component.type";
var ATTR_SERVER_ADDRESS2 = "server.address";
var ATTR_SERVER_PORT2 = "server.port";
var ATTR_ERROR_TYPE2 = "error.type";

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/version.mjs
var VERSION3 = "0.301.2";

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/ExporterMetrics.mjs
var componentCounter = /* @__PURE__ */ new Map();
var ExporterMetrics = class {
  inflight;
  exported;
  duration;
  standardAttrs;
  responseAttributesFromError;
  helper;
  constructor(options) {
    const { componentType, metricsHelper, meterProvider, url, responseAttributesFromError } = options;
    this.responseAttributesFromError = responseAttributesFromError;
    const meter = meterProvider ? meterProvider.getMeter("@opentelemetry/otlp-exporter", VERSION3) : createNoopMeter();
    const counter = componentCounter.get(componentType) ?? 0;
    componentCounter.set(componentType, counter + 1);
    this.standardAttrs = {
      [ATTR_OTEL_COMPONENT_TYPE]: componentType,
      [ATTR_OTEL_COMPONENT_NAME]: `${componentType}/${counter}`
    };
    if (url) {
      let urlToParse = url;
      if (!url.includes("://")) urlToParse = `http://${url}`;
      try {
        const parsedUrl = new URL(urlToParse);
        this.standardAttrs[ATTR_SERVER_ADDRESS2] = parsedUrl.hostname;
        let port = void 0;
        if (parsedUrl.port) port = Number(parsedUrl.port);
        else if (parsedUrl.protocol === "http:") port = 80;
        else if (parsedUrl.protocol === "https:") port = 443;
        if (typeof port === "number") this.standardAttrs[ATTR_SERVER_PORT2] = port;
      } catch {
      }
    }
    this.helper = metricsHelper;
    this.inflight = meter.createUpDownCounter(`otel.sdk.exporter.${this.helper.name}.inflight`, {
      unit: `{${this.helper.name}}`,
      description: `The number of ${this.helper.name}s which were passed to the exporter, but that have not been exported yet (neither successful, nor failed).`
    });
    this.exported = meter.createCounter(`otel.sdk.exporter.${this.helper.name}.exported`, {
      unit: `{${this.helper.name}}`,
      description: `The number of ${this.helper.name}s for which the export has finished, either successful or failed.`
    });
    this.duration = meter.createHistogram("otel.sdk.exporter.operation.duration", {
      unit: "s",
      description: "The duration of exporting a batch of telemetry records.",
      advice: { explicitBucketBoundaries: [] }
    });
  }
  startExport(request) {
    const numItems = this.helper.countItems(request);
    const startTime = hrTime();
    this.inflight.add(numItems, this.standardAttrs);
    return (error) => {
      const endTime = hrTime();
      this.inflight.add(-numItems, this.standardAttrs);
      const exportedAttrs = error ? {
        ...this.standardAttrs,
        [ATTR_ERROR_TYPE2]: error instanceof Error ? error.name : "export_failed"
      } : this.standardAttrs;
      this.exported.add(numItems, exportedAttrs);
      const durationAttrs = {
        ...exportedAttrs,
        ...this.responseAttributesFromError(error)
      };
      const duration = hrTimeToMilliseconds(hrTimeDuration(startTime, endTime)) / 1e3;
      this.duration.record(duration, durationAttrs);
    };
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/metrics/index.mjs
var MetricsExporterMetricsHelper = {
  name: "metric_data_point",
  countItems: (request) => {
    let count = 0;
    for (const scopeMetrics of request.scopeMetrics) for (const metric of scopeMetrics.metrics) count += metric.dataPoints.length;
    return count;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/trace/index.mjs
var TraceExporterMetricsHelper = {
  name: "span",
  countItems: (request) => request.length
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/logs/index.mjs
var LogsExporterMetricsHelper = {
  name: "log",
  countItems: (request) => request.length
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/common/protobuf/utils.mjs
function estimateVarintSize(v) {
  if (v < 0) return 10;
  if (v < 128) return 1;
  if (v < 16384) return 2;
  if (v < 2097152) return 3;
  if (v < 268435456) return 4;
  if (v < 34359738368) return 5;
  if (v < 4398046511104) return 6;
  if (v < 562949953421312) return 7;
  if (v < 72057594037927940) return 8;
  return 9;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/platform/node/base64.mjs
function encodeBase64(bytes) {
  return Buffer.from(bytes).toString("base64");
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/platform/node/utf8.mjs
function utf8ByteLength(str) {
  return Buffer.byteLength(str, "utf8");
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/common/protobuf/protobuf-writer.mjs
var GROWING_BUFFER_DEBUG_MESSAGE = "ProtobufWriter: estimated size was too small, growing buffer.";
var RESERVED_LENGTH_BYTES = 1;
var ProtobufWriter = class {
  _buffer;
  _textEncoder;
  _dataView;
  pos = 0;
  constructor(estimatedSize = 65536) {
    this._buffer = new Uint8Array(estimatedSize);
    this._textEncoder = new TextEncoder();
    this._dataView = new DataView(this._buffer.buffer, this._buffer.byteOffset);
  }
  /**
  * Ensure buffer has capacity for at least size more bytes
  */
  _ensureCapacity(size) {
    const needed = this.pos + size;
    if (needed <= this._buffer.length) return;
    diag.debug(GROWING_BUFFER_DEBUG_MESSAGE);
    let newSize = this._buffer.length * 2;
    while (newSize < needed) newSize *= 2;
    const newBuffer = new Uint8Array(newSize);
    newBuffer.set(this._buffer);
    this._buffer = newBuffer;
    this._dataView = new DataView(this._buffer.buffer, this._buffer.byteOffset);
  }
  /**
  * Get the written bytes as a Uint8Array
  */
  finish() {
    return this._buffer.subarray(0, this.pos);
  }
  /**
  * Insert placeholder for length. Update later with {@link finishLengthDelimited}
  * Returns the position where to write the length.
  */
  startLengthDelimited() {
    const lengthPos = this.pos;
    this._ensureCapacity(RESERVED_LENGTH_BYTES);
    this.pos += RESERVED_LENGTH_BYTES;
    return lengthPos;
  }
  /**
  * Write length varint at placeholder position and shift content forward if needed.
  * Most messages are small (< 128 bytes), so we reserve 1 byte and only shift
  * when the length needs more bytes.
  */
  finishLengthDelimited(pos, length) {
    const v = length >>> 0;
    const varintSize = estimateVarintSize(v);
    if (varintSize > RESERVED_LENGTH_BYTES) {
      const additionalBytes = varintSize - RESERVED_LENGTH_BYTES;
      this._ensureCapacity(additionalBytes);
      this._buffer.copyWithin(pos + varintSize, pos + RESERVED_LENGTH_BYTES, this.pos);
      this.pos += additionalBytes;
    }
    let writePos = pos;
    if (v < 128) this._buffer[writePos] = v;
    else if (v < 16384) {
      this._buffer[writePos++] = v & 127 | 128;
      this._buffer[writePos] = v >>> 7;
    } else if (v < 2097152) {
      this._buffer[writePos++] = v & 127 | 128;
      this._buffer[writePos++] = v >>> 7 & 127 | 128;
      this._buffer[writePos] = v >>> 14;
    } else if (v < 268435456) {
      this._buffer[writePos++] = v & 127 | 128;
      this._buffer[writePos++] = v >>> 7 & 127 | 128;
      this._buffer[writePos++] = v >>> 14 & 127 | 128;
      this._buffer[writePos] = v >>> 21;
    } else {
      this._buffer[writePos++] = v & 127 | 128;
      this._buffer[writePos++] = v >>> 7 & 127 | 128;
      this._buffer[writePos++] = v >>> 14 & 127 | 128;
      this._buffer[writePos++] = v >>> 21 & 127 | 128;
      this._buffer[writePos] = v >>> 28;
    }
  }
  /**
  * Write a sint32 value using zigzag encoding
  */
  writeSint32(value) {
    this.writeVarint((value << 1 ^ value >> 31) >>> 0);
  }
  /**
  * Write a signed 64-bit fixed integer (sfixed64) from a JS number.
  * Handles negative values via two's complement.
  */
  writeSfixed64(value) {
    let low;
    let high;
    if (value >= 0) {
      low = value >>> 0;
      high = value / 4294967296 >>> 0;
    } else {
      const abs = Math.abs(value);
      low = abs >>> 0;
      high = abs / 4294967296 >>> 0;
      low = ~low >>> 0;
      high = ~high >>> 0;
      low = low + 1 >>> 0;
      if (low === 0) high = high + 1 >>> 0;
    }
    this.writeFixed64(low, high);
  }
  /**
  * Write a varint (variable-length integer)
  */
  writeVarint(value) {
    this._ensureCapacity(estimateVarintSize(value));
    if (value >= 0 && value <= 4294967295) {
      let v = value >>> 0;
      while (v > 127) {
        this._buffer[this.pos++] = v & 127 | 128;
        v >>>= 7;
      }
      this._buffer[this.pos++] = v;
    } else {
      let low;
      let high;
      if (value >= 0) {
        low = value >>> 0;
        high = value / 4294967296 >>> 0;
      } else {
        const abs = Math.abs(value);
        low = abs >>> 0;
        high = abs / 4294967296 >>> 0;
        low = ~low >>> 0;
        high = ~high >>> 0;
        low = low + 1 >>> 0;
        if (low === 0) high = high + 1 >>> 0;
      }
      while (high > 0 || low > 127) {
        this._buffer[this.pos++] = low & 127 | 128;
        low = (low >>> 7 | high << 25) >>> 0;
        high >>>= 7;
      }
      this._buffer[this.pos++] = low & 127;
    }
  }
  /**
  * Write a 32-bit fixed integer (little-endian)
  */
  writeFixed32(value) {
    this._ensureCapacity(4);
    const v = value >>> 0;
    this._buffer[this.pos++] = v & 255;
    this._buffer[this.pos++] = v >>> 8 & 255;
    this._buffer[this.pos++] = v >>> 16 & 255;
    this._buffer[this.pos++] = v >>> 24 & 255;
  }
  /**
  * Write a 64-bit fixed integer (little-endian)
  * @param low - Low 32 bits
  * @param high - High 32 bits
  */
  writeFixed64(low, high) {
    this._ensureCapacity(8);
    const l = low >>> 0;
    const h = high >>> 0;
    this._buffer[this.pos++] = l & 255;
    this._buffer[this.pos++] = l >>> 8 & 255;
    this._buffer[this.pos++] = l >>> 16 & 255;
    this._buffer[this.pos++] = l >>> 24 & 255;
    this._buffer[this.pos++] = h & 255;
    this._buffer[this.pos++] = h >>> 8 & 255;
    this._buffer[this.pos++] = h >>> 16 & 255;
    this._buffer[this.pos++] = h >>> 24 & 255;
  }
  /**
  * Write length-delimited data (varint length + bytes)
  */
  writeBytes(bytes) {
    this.writeVarint(bytes.length);
    this._ensureCapacity(bytes.length);
    this._buffer.set(bytes, this.pos);
    this.pos += bytes.length;
  }
  /**
  * Write a field key (field number + wire type)
  */
  writeTag(fieldNumber, wireType) {
    this.writeVarint(fieldNumber << 3 | wireType);
  }
  /**
  * Write a double (64-bit IEEE 754)
  */
  writeDouble(value) {
    this._ensureCapacity(8);
    this._dataView.setFloat64(this.pos, value, true);
    this.pos += 8;
  }
  /**
  * Write a string as UTF-8 bytes (length-delimited)
  */
  writeString(str) {
    const len = str.length;
    if (len < 128) {
      let i = 0;
      while (i < len && str.charCodeAt(i) < 128) i++;
      if (i === len) {
        this.writeVarint(len);
        this._ensureCapacity(len);
        for (i = 0; i < len; i++) this._buffer[this.pos++] = str.charCodeAt(i);
        return;
      }
    }
    const byteLength = utf8ByteLength(str);
    this.writeVarint(byteLength);
    this._ensureCapacity(byteLength);
    this.pos += this._textEncoder.encodeInto(str, this._buffer.subarray(this.pos)).written;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/common/hex-to-binary.mjs
function intValue(charCode) {
  if (charCode >= 48 && charCode <= 57) return charCode - 48;
  if (charCode >= 97 && charCode <= 102) return charCode - 87;
  return charCode - 55;
}
function hexToBinary(hexStr) {
  const buf = new Uint8Array(hexStr.length / 2);
  let offset = 0;
  for (let i = 0; i < hexStr.length; i += 2) {
    const hi = intValue(hexStr.charCodeAt(i));
    const lo = intValue(hexStr.charCodeAt(i + 1));
    buf[offset++] = hi << 4 | lo;
  }
  return buf;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/common/protobuf/common-serializer.mjs
function writeHrTimeAsFixed64(serializer, hrTime2) {
  const seconds = hrTime2[0];
  const nanos = hrTime2[1];
  const nanosPerSecond = 1e9;
  const secondsLower16Bits = seconds & 65535;
  const secondsUpperBits = seconds / 65536 >>> 0;
  const nanosFromLower16Bits = secondsLower16Bits * nanosPerSecond;
  const nanosFromUpperBits = secondsUpperBits * nanosPerSecond;
  const lower16ContributionLow32 = nanosFromLower16Bits >>> 0;
  const lower16ContributionHigh32 = Math.floor(nanosFromLower16Bits / 4294967296);
  const upperBitsContributionLow32 = (nanosFromUpperBits & 65535) * 65536 >>> 0;
  const upperBitsContributionHigh32 = nanosFromUpperBits / 65536 >>> 0;
  const low32WithCarry = lower16ContributionLow32 + upperBitsContributionLow32 + nanos;
  const totalLow = low32WithCarry >>> 0;
  const carry = Math.floor(low32WithCarry / 4294967296);
  const totalHigh = lower16ContributionHigh32 + upperBitsContributionHigh32 + carry >>> 0;
  serializer.writeFixed64(totalLow, totalHigh);
}
function writeAttributes(writer, attributes, fieldNumber) {
  for (const key in attributes) {
    if (!Object.prototype.hasOwnProperty.call(attributes, key)) continue;
    const value = attributes[key];
    writer.writeTag(fieldNumber, 2);
    const kvStart = writer.startLengthDelimited();
    const startPos = writer.pos;
    writeKeyValue(writer, key, value);
    writer.finishLengthDelimited(kvStart, writer.pos - startPos);
  }
}
function writeKeyValue(writer, key, value) {
  writer.writeTag(1, 2);
  writer.writeString(key);
  writer.writeTag(2, 2);
  const valueStart = writer.startLengthDelimited();
  const startPos = writer.pos;
  writeAnyValue(writer, value);
  writer.finishLengthDelimited(valueStart, writer.pos - startPos);
}
var MIN_64_BIT_INT = -(2 ** 63);
var MAX_64_BIT_INT = 2 ** 63;
function writeAnyValue(writer, value) {
  const t = typeof value;
  if (t === "string") {
    writer.writeTag(1, 2);
    writer.writeString(value);
  } else if (t === "boolean") {
    writer.writeTag(2, 0);
    writer.writeVarint(value ? 1 : 0);
  } else if (t === "number") {
    const numValue = value;
    if (Number.isInteger(numValue) && numValue >= MIN_64_BIT_INT && numValue < MAX_64_BIT_INT) {
      writer.writeTag(3, 0);
      writer.writeVarint(numValue);
    } else {
      writer.writeTag(4, 1);
      writer.writeDouble(numValue);
    }
  } else if (value instanceof Uint8Array) {
    writer.writeTag(7, 2);
    writer.writeBytes(value);
  } else if (Array.isArray(value)) {
    writer.writeTag(5, 2);
    const arrayStart = writer.startLengthDelimited();
    const arrayStartPos = writer.pos;
    for (const item of value) {
      writer.writeTag(1, 2);
      const itemStart = writer.startLengthDelimited();
      const itemStartPos = writer.pos;
      writeAnyValue(writer, item);
      writer.finishLengthDelimited(itemStart, writer.pos - itemStartPos);
    }
    writer.finishLengthDelimited(arrayStart, writer.pos - arrayStartPos);
  } else if (t === "object" && value != null) {
    writer.writeTag(6, 2);
    const kvlistStart = writer.startLengthDelimited();
    const kvlistStartPos = writer.pos;
    const obj = value;
    for (const k in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
      const v = obj[k];
      writer.writeTag(1, 2);
      const kvStart = writer.startLengthDelimited();
      const kvStartPos = writer.pos;
      writer.writeTag(1, 2);
      writer.writeString(k);
      writer.writeTag(2, 2);
      const valueStart = writer.startLengthDelimited();
      const valueStartPos = writer.pos;
      writeAnyValue(writer, v);
      writer.finishLengthDelimited(valueStart, writer.pos - valueStartPos);
      writer.finishLengthDelimited(kvStart, writer.pos - kvStartPos);
    }
    writer.finishLengthDelimited(kvlistStart, writer.pos - kvlistStartPos);
  }
}
function writeInstrumentationScope(writer, scope, fieldNumber) {
  writer.writeTag(fieldNumber, 2);
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  writer.writeTag(1, 2);
  writer.writeString(scope.name);
  if (scope.version) {
    writer.writeTag(2, 2);
    writer.writeString(scope.version);
  }
  if (scope.attributes) writeAttributes(writer, scope.attributes, 3);
  if (scope.droppedAttributesCount) {
    writer.writeTag(4, 0);
    writer.writeVarint(scope.droppedAttributesCount);
  }
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function writeResource(writer, resource, fieldNumber) {
  writer.writeTag(fieldNumber, 2);
  const resourceStart = writer.startLengthDelimited();
  const resourceStartPos = writer.pos;
  if (resource.attributes) writeAttributes(writer, resource.attributes, 1);
  writer.writeTag(2, 0);
  writer.writeVarint(0);
  writer.finishLengthDelimited(resourceStart, writer.pos - resourceStartPos);
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/common/protobuf/protobuf-size-estimator.mjs
var ProtobufSizeEstimator = class {
  pos = 0;
  startLengthDelimited() {
    return this.pos;
  }
  finishLengthDelimited(_, length) {
    this.pos += estimateVarintSize(length);
  }
  writeVarint(value) {
    this.pos += estimateVarintSize(value);
  }
  writeSint32(value) {
    this.pos += estimateVarintSize((value << 1 ^ value >> 31) >>> 0);
  }
  writeSfixed64(_value) {
    this.pos += 8;
  }
  writeFixed32(_value) {
    this.pos += 4;
  }
  writeFixed64(_low, _high) {
    this.pos += 8;
  }
  writeBytes(bytes) {
    this.pos += estimateVarintSize(bytes.length);
    this.pos += bytes.length;
  }
  writeTag(fieldNumber, wireType) {
    this.writeVarint(fieldNumber << 3 | wireType);
  }
  writeDouble(_value) {
    this.pos += 8;
  }
  writeString(str) {
    const byteLen = utf8ByteLength(str);
    this.pos += estimateVarintSize(byteLen);
    this.pos += byteLen;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/logs/protobuf/logs-serializer.mjs
function serializeLogRecord(writer, logRecord) {
  const logStart = writer.startLengthDelimited();
  const logStartPos = writer.pos;
  writer.writeTag(1, 1);
  writeHrTimeAsFixed64(writer, logRecord.hrTime);
  if (logRecord.severityNumber !== void 0 && logRecord.severityNumber !== SeverityNumber.UNSPECIFIED) {
    writer.writeTag(2, 0);
    writer.writeVarint(logRecord.severityNumber);
  }
  if (logRecord.severityText) {
    writer.writeTag(3, 2);
    writer.writeString(logRecord.severityText);
  }
  if (logRecord.body !== void 0) {
    writer.writeTag(5, 2);
    const bodyStart = writer.startLengthDelimited();
    const bodyStartPos = writer.pos;
    writeAnyValue(writer, logRecord.body);
    writer.finishLengthDelimited(bodyStart, writer.pos - bodyStartPos);
  }
  if (logRecord.attributes) writeAttributes(writer, logRecord.attributes, 6);
  writer.writeTag(7, 0);
  writer.writeVarint(logRecord.droppedAttributesCount);
  if (logRecord.spanContext?.traceFlags) {
    writer.writeTag(8, 5);
    writer.writeFixed32(logRecord.spanContext.traceFlags);
  }
  if (logRecord.spanContext?.traceId) {
    writer.writeTag(9, 2);
    writer.writeBytes(hexToBinary(logRecord.spanContext.traceId));
  }
  if (logRecord.spanContext?.spanId) {
    writer.writeTag(10, 2);
    writer.writeBytes(hexToBinary(logRecord.spanContext.spanId));
  }
  writer.writeTag(11, 1);
  writeHrTimeAsFixed64(writer, logRecord.hrTimeObserved);
  if (logRecord.eventName) {
    writer.writeTag(12, 2);
    writer.writeString(logRecord.eventName);
  }
  writer.finishLengthDelimited(logStart, writer.pos - logStartPos);
}
function serializeScopeLogs(writer, scope, logRecords) {
  const scopeLogsStart = writer.startLengthDelimited();
  const scopeLogsStartPos = writer.pos;
  writeInstrumentationScope(writer, scope, 1);
  for (const logRecord of logRecords) {
    writer.writeTag(2, 2);
    serializeLogRecord(writer, logRecord);
  }
  if (scope.schemaUrl) {
    writer.writeTag(3, 2);
    writer.writeString(scope.schemaUrl);
  }
  writer.finishLengthDelimited(scopeLogsStart, writer.pos - scopeLogsStartPos);
}
function serializeResourceLogs(writer, resource, scopeMap) {
  const resourceLogsStart = writer.startLengthDelimited();
  const resourceLogsStartPos = writer.pos;
  writeResource(writer, resource, 1);
  for (const scopeLogs of scopeMap.values()) {
    writer.writeTag(2, 2);
    const scope = scopeLogs[0].instrumentationScope;
    serializeScopeLogs(writer, scope, scopeLogs);
  }
  if (resource.schemaUrl) {
    writer.writeTag(3, 2);
    writer.writeString(resource.schemaUrl);
  }
  writer.finishLengthDelimited(resourceLogsStart, writer.pos - resourceLogsStartPos);
}
function createResourceMap(logRecords) {
  const resourceMap = /* @__PURE__ */ new Map();
  for (const record of logRecords) {
    const resource = record.resource;
    const scope = record.instrumentationScope;
    let ismMap = resourceMap.get(resource);
    if (!ismMap) {
      ismMap = /* @__PURE__ */ new Map();
      resourceMap.set(resource, ismMap);
    }
    let records = ismMap.get(scope);
    if (!records) {
      records = [];
      ismMap.set(scope, records);
    }
    records.push(record);
  }
  return resourceMap;
}
function serializeLogsExportRequest(logRecords) {
  const resourceMap = createResourceMap(logRecords);
  const estimator = new ProtobufSizeEstimator();
  for (const [resource, scopeMap] of resourceMap) {
    estimator.writeTag(1, 2);
    serializeResourceLogs(estimator, resource, scopeMap);
  }
  const writer = new ProtobufWriter(estimator.pos);
  for (const [resource, scopeMap] of resourceMap) {
    writer.writeTag(1, 2);
    serializeResourceLogs(writer, resource, scopeMap);
  }
  return writer.finish();
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/common/protobuf/protobuf-reader.mjs
var ProtobufReader = class {
  pos = 0;
  _buf;
  _textDecoder;
  constructor(buf) {
    this._buf = buf;
    this._textDecoder = new TextDecoder();
  }
  isAtEnd() {
    return this.pos >= this._buf.length;
  }
  /** Read a varint and decode it as a tag, returning field number and wire type. */
  readTag() {
    const raw = this.readVarint();
    return {
      fieldNumber: raw >>> 3,
      wireType: raw & 7
    };
  }
  /**
  * Read a base-128 varint.
  * Returns a JS `number`; precision above 2^53 is silently lost.
  * Throws if the buffer is truncated mid-varint.
  */
  readVarint() {
    let result = 0;
    let shift = 0;
    let terminated = false;
    while (this.pos < this._buf.length) {
      const b = this._buf[this.pos++];
      result += (b & 127) * Math.pow(2, shift);
      shift += 7;
      if ((b & 128) === 0) {
        terminated = true;
        break;
      }
    }
    if (!terminated) throw new Error("Truncated buffer: unexpected end of data while reading varint");
    return result;
  }
  /** Read a length-delimited byte sequence (bytes field or embedded message). */
  readBytes() {
    const len = this.readVarint();
    if (this.pos + len > this._buf.length) throw new Error(`Truncated buffer: expected ${len} bytes at position ${this.pos}, but only ${this._buf.length - this.pos} available`);
    const slice = this._buf.subarray(this.pos, this.pos + len);
    this.pos += len;
    return slice;
  }
  /** Read a length-delimited UTF-8 string. */
  readString() {
    return this._textDecoder.decode(this.readBytes());
  }
  /**
  * Skip an unknown field.
  * Handles wire types 0 (varint), 1 (64-bit), 2 (length-delimited),
  * and 5 (32-bit).
  *
  * Wire types 3 and 4 (start-group / end-group) are deprecated in proto3
  * and are not used by any OpenTelemetry proto definition. Encountering
  * them is treated as an error.
  */
  skip(wireType) {
    switch (wireType) {
      case 0:
        this.readVarint();
        break;
      case 1:
        this.pos += 8;
        break;
      case 2:
        this.readBytes();
        break;
      case 5:
        this.pos += 4;
        break;
      default:
        throw new Error(`Unknown wire type ${wireType}, cannot safely skip`);
    }
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/logs/protobuf/response-deserializer.mjs
function deserializePartialSuccess(data) {
  const reader = new ProtobufReader(data);
  const result = {};
  while (!reader.isAtEnd()) {
    const { fieldNumber, wireType } = reader.readTag();
    switch (fieldNumber) {
      case 1:
        if (wireType === 0) result.rejectedLogRecords = reader.readVarint();
        else reader.skip(wireType);
        break;
      case 2:
        if (wireType === 2) result.errorMessage = reader.readString();
        else reader.skip(wireType);
        break;
      default:
        reader.skip(wireType);
    }
  }
  return result;
}
function deserializeExportLogsServiceResponse(data) {
  const reader = new ProtobufReader(data);
  const result = {};
  while (!reader.isAtEnd()) {
    const { fieldNumber, wireType } = reader.readTag();
    switch (fieldNumber) {
      case 1:
        if (wireType === 2) result.partialSuccess = deserializePartialSuccess(reader.readBytes());
        else reader.skip(wireType);
        break;
      default:
        reader.skip(wireType);
    }
  }
  return result;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/logs/protobuf/logs.mjs
var ProtobufLogsSerializer = {
  serializeRequest: (arg) => {
    return serializeLogsExportRequest(arg);
  },
  deserializeResponse: (arg) => {
    return deserializeExportLogsServiceResponse(arg);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/export/AggregationTemporality.mjs
var AggregationTemporality = /* @__PURE__ */ (function(AggregationTemporality2) {
  AggregationTemporality2[AggregationTemporality2["DELTA"] = 0] = "DELTA";
  AggregationTemporality2[AggregationTemporality2["CUMULATIVE"] = 1] = "CUMULATIVE";
  return AggregationTemporality2;
})({});

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/export/MetricData.mjs
var InstrumentType = /* @__PURE__ */ (function(InstrumentType2) {
  InstrumentType2["COUNTER"] = "COUNTER";
  InstrumentType2["GAUGE"] = "GAUGE";
  InstrumentType2["HISTOGRAM"] = "HISTOGRAM";
  InstrumentType2["UP_DOWN_COUNTER"] = "UP_DOWN_COUNTER";
  InstrumentType2["OBSERVABLE_COUNTER"] = "OBSERVABLE_COUNTER";
  InstrumentType2["OBSERVABLE_GAUGE"] = "OBSERVABLE_GAUGE";
  InstrumentType2["OBSERVABLE_UP_DOWN_COUNTER"] = "OBSERVABLE_UP_DOWN_COUNTER";
  return InstrumentType2;
})({});
var DataPointType = /* @__PURE__ */ (function(DataPointType2) {
  DataPointType2[DataPointType2["HISTOGRAM"] = 0] = "HISTOGRAM";
  DataPointType2[DataPointType2["EXPONENTIAL_HISTOGRAM"] = 1] = "EXPONENTIAL_HISTOGRAM";
  DataPointType2[DataPointType2["GAUGE"] = 2] = "GAUGE";
  DataPointType2[DataPointType2["SUM"] = 3] = "SUM";
  return DataPointType2;
})({});

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/utils.mjs
function hashAttributes(attributes) {
  let keys = Object.keys(attributes);
  if (keys.length === 0) return "";
  keys = keys.sort();
  return JSON.stringify(keys.map((key) => [key, attributes[key]]));
}
function instrumentationScopeId(instrumentationScope) {
  return `${instrumentationScope.name}:${instrumentationScope.version ?? ""}:${instrumentationScope.schemaUrl ?? ""}`;
}
var TimeoutError3 = class TimeoutError4 extends Error {
  constructor(message) {
    super(message);
    Object.setPrototypeOf(this, TimeoutError4.prototype);
  }
};
function callWithTimeout2(promise, timeout) {
  let timeoutHandle;
  const timeoutPromise = new Promise(function timeoutFunction(_resolve, reject) {
    timeoutHandle = setTimeout(function timeoutHandler() {
      reject(new TimeoutError3("Operation timed out."));
    }, timeout);
  });
  return Promise.race([promise, timeoutPromise]).then((result) => {
    clearTimeout(timeoutHandle);
    return result;
  }, (reason) => {
    clearTimeout(timeoutHandle);
    throw reason;
  });
}
function setEquals(lhs, rhs) {
  if (lhs.size !== rhs.size) return false;
  for (const item of lhs) if (!rhs.has(item)) return false;
  return true;
}
function binarySearchUB(arr, value) {
  let lo = 0;
  let hi = arr.length - 1;
  let ret = arr.length;
  while (hi >= lo) {
    const mid = lo + Math.trunc((hi - lo) / 2);
    if (arr[mid] < value) lo = mid + 1;
    else {
      ret = mid;
      hi = mid - 1;
    }
  }
  return ret;
}
function equalsCaseInsensitive(lhs, rhs) {
  return lhs.toLowerCase() === rhs.toLowerCase();
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/Drop.mjs
var DropAggregator = class {
  kind = 0;
  createAccumulation() {
  }
  merge(_previous, _delta) {
  }
  diff(_previous, _current) {
  }
  toMetricData(_descriptor, _aggregationTemporality, _accumulationByAttributes, _endTime) {
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/Histogram.mjs
function createNewEmptyCheckpoint(boundaries) {
  const counts = boundaries.map(() => 0);
  counts.push(0);
  return {
    buckets: {
      boundaries,
      counts
    },
    sum: 0,
    count: 0,
    hasMinMax: false,
    min: Infinity,
    max: -Infinity
  };
}
var HistogramAccumulation = class {
  startTime;
  _boundaries;
  _recordMinMax;
  _current;
  constructor(startTime, boundaries, recordMinMax = true, current = createNewEmptyCheckpoint(boundaries)) {
    this.startTime = startTime;
    this._boundaries = boundaries;
    this._recordMinMax = recordMinMax;
    this._current = current;
  }
  record(value) {
    if (Number.isNaN(value)) return;
    this._current.count += 1;
    this._current.sum += value;
    if (this._recordMinMax) {
      this._current.min = Math.min(value, this._current.min);
      this._current.max = Math.max(value, this._current.max);
      this._current.hasMinMax = true;
    }
    const idx = binarySearchUB(this._boundaries, value);
    this._current.buckets.counts[idx] += 1;
  }
  setStartTime(startTime) {
    this.startTime = startTime;
  }
  toPointValue() {
    return this._current;
  }
};
var HistogramAggregator = class {
  kind = 3;
  _boundaries;
  _recordMinMax;
  /**
  * @param _boundaries sorted upper bounds of recorded values.
  * @param _recordMinMax If set to true, min and max will be recorded. Otherwise, min and max will not be recorded.
  */
  constructor(boundaries, recordMinMax) {
    this._boundaries = boundaries;
    this._recordMinMax = recordMinMax;
  }
  createAccumulation(startTime) {
    return new HistogramAccumulation(startTime, this._boundaries, this._recordMinMax);
  }
  /**
  * Return the result of the merge of two histogram accumulations. As long as one Aggregator
  * instance produces all Accumulations with constant boundaries we don't need to worry about
  * merging accumulations with different boundaries.
  */
  merge(previous, delta) {
    const previousValue = previous.toPointValue();
    const deltaValue = delta.toPointValue();
    const previousCounts = previousValue.buckets.counts;
    const deltaCounts = deltaValue.buckets.counts;
    const mergedCounts = new Array(previousCounts.length);
    for (let idx = 0; idx < previousCounts.length; idx++) mergedCounts[idx] = previousCounts[idx] + deltaCounts[idx];
    let min = Infinity;
    let max = -Infinity;
    if (this._recordMinMax) {
      if (previousValue.hasMinMax && deltaValue.hasMinMax) {
        min = Math.min(previousValue.min, deltaValue.min);
        max = Math.max(previousValue.max, deltaValue.max);
      } else if (previousValue.hasMinMax) {
        min = previousValue.min;
        max = previousValue.max;
      } else if (deltaValue.hasMinMax) {
        min = deltaValue.min;
        max = deltaValue.max;
      }
    }
    return new HistogramAccumulation(previous.startTime, previousValue.buckets.boundaries, this._recordMinMax, {
      buckets: {
        boundaries: previousValue.buckets.boundaries,
        counts: mergedCounts
      },
      count: previousValue.count + deltaValue.count,
      sum: previousValue.sum + deltaValue.sum,
      hasMinMax: this._recordMinMax && (previousValue.hasMinMax || deltaValue.hasMinMax),
      min,
      max
    });
  }
  /**
  * Returns a new DELTA aggregation by comparing two cumulative measurements.
  */
  diff(previous, current) {
    const previousValue = previous.toPointValue();
    const currentValue = current.toPointValue();
    const previousCounts = previousValue.buckets.counts;
    const currentCounts = currentValue.buckets.counts;
    const diffedCounts = new Array(previousCounts.length);
    for (let idx = 0; idx < previousCounts.length; idx++) diffedCounts[idx] = currentCounts[idx] - previousCounts[idx];
    return new HistogramAccumulation(current.startTime, previousValue.buckets.boundaries, this._recordMinMax, {
      buckets: {
        boundaries: previousValue.buckets.boundaries,
        counts: diffedCounts
      },
      count: currentValue.count - previousValue.count,
      sum: currentValue.sum - previousValue.sum,
      hasMinMax: false,
      min: Infinity,
      max: -Infinity
    });
  }
  toMetricData(descriptor, aggregationTemporality, accumulationByAttributes, endTime) {
    return {
      descriptor,
      aggregationTemporality,
      dataPointType: 0,
      dataPoints: accumulationByAttributes.map(([attributes, accumulation]) => {
        const pointValue = accumulation.toPointValue();
        const allowsNegativeValues = descriptor.type === "GAUGE" || descriptor.type === "UP_DOWN_COUNTER" || descriptor.type === "OBSERVABLE_GAUGE" || descriptor.type === "OBSERVABLE_UP_DOWN_COUNTER";
        return {
          attributes,
          startTime: accumulation.startTime,
          endTime,
          value: {
            min: pointValue.hasMinMax ? pointValue.min : void 0,
            max: pointValue.hasMinMax ? pointValue.max : void 0,
            sum: !allowsNegativeValues ? pointValue.sum : void 0,
            buckets: pointValue.buckets,
            count: pointValue.count
          }
        };
      })
    };
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/exponential-histogram/Buckets.mjs
var Buckets = class Buckets2 {
  backing;
  indexBase;
  indexStart;
  indexEnd;
  /**
  * The term index refers to the number of the exponential histogram bucket
  * used to determine its boundaries. The lower boundary of a bucket is
  * determined by base ** index and the upper boundary of a bucket is
  * determined by base ** (index + 1). index values are signed to account
  * for values less than or equal to 1.
  *
  * indexBase is the index of the 0th position in the
  * backing array, i.e., backing[0] is the count
  * in the bucket with index `indexBase`.
  *
  * indexStart is the smallest index value represented
  * in the backing array.
  *
  * indexEnd is the largest index value represented in
  * the backing array.
  */
  constructor(backing = new BucketsBacking(), indexBase = 0, indexStart = 0, indexEnd = 0) {
    this.backing = backing;
    this.indexBase = indexBase;
    this.indexStart = indexStart;
    this.indexEnd = indexEnd;
  }
  /**
  * Offset is the bucket index of the smallest entry in the counts array
  * @returns {number}
  */
  get offset() {
    return this.indexStart;
  }
  /**
  * Buckets is a view into the backing array.
  * @returns {number}
  */
  get length() {
    if (this.backing.length === 0) return 0;
    if (this.indexEnd === this.indexStart && this.at(0) === 0) return 0;
    return this.indexEnd - this.indexStart + 1;
  }
  /**
  * An array of counts, where count[i] carries the count
  * of the bucket at index (offset+i).  count[i] is the count of
  * values greater than base^(offset+i) and less than or equal to
  * base^(offset+i+1).
  * @returns {number} The logical counts based on the backing array
  */
  counts() {
    return Array.from({ length: this.length }, (_, i) => this.at(i));
  }
  /**
  * At returns the count of the bucket at a position in the logical
  * array of counts.
  * @param position
  * @returns {number}
  */
  at(position) {
    const bias = this.indexBase - this.indexStart;
    if (position < bias) position += this.backing.length;
    position -= bias;
    return this.backing.countAt(position);
  }
  /**
  * incrementBucket increments the backing array index by `increment`
  * @param bucketIndex
  * @param increment
  */
  incrementBucket(bucketIndex, increment) {
    this.backing.increment(bucketIndex, increment);
  }
  /**
  * decrementBucket decrements the backing array index by `decrement`
  * if decrement is greater than the current value, it's set to 0.
  * @param bucketIndex
  * @param decrement
  */
  decrementBucket(bucketIndex, decrement) {
    this.backing.decrement(bucketIndex, decrement);
  }
  /**
  * trim removes leading and / or trailing zero buckets (which can occur
  * after diffing two histos) and rotates the backing array so that the
  * smallest non-zero index is in the 0th position of the backing array
  */
  trim() {
    for (let i = 0; i < this.length; i++) if (this.at(i) !== 0) {
      this.indexStart += i;
      break;
    } else if (i === this.length - 1) {
      this.indexStart = this.indexEnd = this.indexBase = 0;
      return;
    }
    for (let i = this.length - 1; i >= 0; i--) if (this.at(i) !== 0) {
      this.indexEnd -= this.length - i - 1;
      break;
    }
    this._rotate();
  }
  /**
  * downscale first rotates, then collapses 2**`by`-to-1 buckets.
  * @param by
  */
  downscale(by) {
    this._rotate();
    const size = 1 + this.indexEnd - this.indexStart;
    const each = 1 << by;
    let inpos = 0;
    let outpos = 0;
    for (let pos = this.indexStart; pos <= this.indexEnd; ) {
      let mod = pos % each;
      if (mod < 0) mod += each;
      for (let i = mod; i < each && inpos < size; i++) {
        this._relocateBucket(outpos, inpos);
        inpos++;
        pos++;
      }
      outpos++;
    }
    this.indexStart >>= by;
    this.indexEnd >>= by;
    this.indexBase = this.indexStart;
  }
  /**
  * Clone returns a deep copy of Buckets
  * @returns {Buckets}
  */
  clone() {
    return new Buckets2(this.backing.clone(), this.indexBase, this.indexStart, this.indexEnd);
  }
  /**
  * _rotate shifts the backing array contents so that indexStart ==
  * indexBase to simplify the downscale logic.
  */
  _rotate() {
    const bias = this.indexBase - this.indexStart;
    if (bias === 0) return;
    else if (bias > 0) {
      this.backing.reverse(0, this.backing.length);
      this.backing.reverse(0, bias);
      this.backing.reverse(bias, this.backing.length);
    } else {
      this.backing.reverse(0, this.backing.length);
      this.backing.reverse(0, this.backing.length + bias);
    }
    this.indexBase = this.indexStart;
  }
  /**
  * _relocateBucket adds the count in counts[src] to counts[dest] and
  * resets count[src] to zero.
  */
  _relocateBucket(dest, src) {
    if (dest === src) return;
    this.incrementBucket(dest, this.backing.emptyBucket(src));
  }
};
var BucketsBacking = class BucketsBacking2 {
  _counts;
  constructor(counts = [0]) {
    this._counts = counts;
  }
  /**
  * length returns the physical size of the backing array, which
  * is >= buckets.length()
  */
  get length() {
    return this._counts.length;
  }
  /**
  * countAt returns the count in a specific bucket
  */
  countAt(pos) {
    return this._counts[pos];
  }
  /**
  * growTo grows a backing array and copies old entries
  * into their correct new positions.
  */
  growTo(newSize, oldPositiveLimit, newPositiveLimit) {
    const tmp = new Array(newSize).fill(0);
    tmp.splice(newPositiveLimit, this._counts.length - oldPositiveLimit, ...this._counts.slice(oldPositiveLimit));
    tmp.splice(0, oldPositiveLimit, ...this._counts.slice(0, oldPositiveLimit));
    this._counts = tmp;
  }
  /**
  * reverse the items in the backing array in the range [from, limit).
  */
  reverse(from, limit) {
    const num = Math.floor((from + limit) / 2) - from;
    for (let i = 0; i < num; i++) {
      const tmp = this._counts[from + i];
      this._counts[from + i] = this._counts[limit - i - 1];
      this._counts[limit - i - 1] = tmp;
    }
  }
  /**
  * emptyBucket empties the count from a bucket, for
  * moving into another.
  */
  emptyBucket(src) {
    const tmp = this._counts[src];
    this._counts[src] = 0;
    return tmp;
  }
  /**
  * increments a bucket by `increment`
  */
  increment(bucketIndex, increment) {
    this._counts[bucketIndex] += increment;
  }
  /**
  * decrements a bucket by `decrement`
  */
  decrement(bucketIndex, decrement) {
    if (this._counts[bucketIndex] >= decrement) this._counts[bucketIndex] -= decrement;
    else this._counts[bucketIndex] = 0;
  }
  /**
  * clone returns a deep copy of BucketsBacking
  */
  clone() {
    return new BucketsBacking2([...this._counts]);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/exponential-histogram/util.mjs
function ldexp(frac, exp) {
  if (frac === 0 || frac === Number.POSITIVE_INFINITY || frac === Number.NEGATIVE_INFINITY || Number.isNaN(frac)) return frac;
  return frac * Math.pow(2, exp);
}
function nextGreaterSquare(v) {
  v--;
  v |= v >> 1;
  v |= v >> 2;
  v |= v >> 4;
  v |= v >> 8;
  v |= v >> 16;
  v++;
  return v;
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/exponential-histogram/mapping/types.mjs
var MappingError = class extends Error {
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/exponential-histogram/mapping/ieee754.mjs
var EXPONENT_MASK = 2146435072;
var SIGNIFICAND_MASK = 1048575;
var EXPONENT_BIAS = 1023;
var MIN_NORMAL_EXPONENT = -1022;
var MAX_NORMAL_EXPONENT = EXPONENT_BIAS;
var MIN_VALUE = Math.pow(2, -1022);
var dv = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(8));
function floatBits(value) {
  dv.setFloat64(0, value);
  return {
    hi: dv.getUint32(0),
    lo: dv.getUint32(4)
  };
}
function getNormalBase2(value) {
  const { hi } = floatBits(value);
  return ((hi & EXPONENT_MASK) >> 20) - EXPONENT_BIAS;
}
function isPowerOfTwo(value) {
  const { hi, lo } = floatBits(value);
  return (hi & SIGNIFICAND_MASK) === 0 && lo === 0;
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/exponential-histogram/mapping/ExponentMapping.mjs
var ExponentMapping = class {
  _shift;
  constructor(scale) {
    this._shift = -scale;
  }
  /**
  * Maps positive floating point values to indexes corresponding to scale
  * @param value
  * @returns {number} index for provided value at the current scale
  */
  mapToIndex(value) {
    if (value < MIN_VALUE) return this._minNormalLowerBoundaryIndex();
    return getNormalBase2(value) + (isPowerOfTwo(value) ? -1 : 0) >> this._shift;
  }
  /**
  * Returns the lower bucket boundary for the given index for scale
  *
  * @param index
  * @returns {number}
  */
  lowerBoundary(index) {
    const minIndex = this._minNormalLowerBoundaryIndex();
    if (index < minIndex) throw new MappingError(`underflow: ${index} is < minimum lower boundary: ${minIndex}`);
    const maxIndex = this._maxNormalLowerBoundaryIndex();
    if (index > maxIndex) throw new MappingError(`overflow: ${index} is > maximum lower boundary: ${maxIndex}`);
    return ldexp(1, index << this._shift);
  }
  /**
  * The scale used by this mapping
  * @returns {number}
  */
  get scale() {
    if (this._shift === 0) return 0;
    return -this._shift;
  }
  _minNormalLowerBoundaryIndex() {
    let index = MIN_NORMAL_EXPONENT >> this._shift;
    if (this._shift < 2) index--;
    return index;
  }
  _maxNormalLowerBoundaryIndex() {
    return MAX_NORMAL_EXPONENT >> this._shift;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/exponential-histogram/mapping/LogarithmMapping.mjs
var LogarithmMapping = class {
  _scale;
  _scaleFactor;
  _inverseFactor;
  constructor(scale) {
    this._scale = scale;
    this._scaleFactor = ldexp(Math.LOG2E, scale);
    this._inverseFactor = ldexp(Math.LN2, -scale);
  }
  /**
  * Maps positive floating point values to indexes corresponding to scale
  * @param value
  * @returns {number} index for provided value at the current scale
  */
  mapToIndex(value) {
    if (value <= MIN_VALUE) return this._minNormalLowerBoundaryIndex() - 1;
    if (isPowerOfTwo(value)) return (getNormalBase2(value) << this._scale) - 1;
    const index = Math.floor(Math.log(value) * this._scaleFactor);
    const maxIndex = this._maxNormalLowerBoundaryIndex();
    if (index >= maxIndex) return maxIndex;
    return index;
  }
  /**
  * Returns the lower bucket boundary for the given index for scale
  *
  * @param index
  * @returns {number}
  */
  lowerBoundary(index) {
    const maxIndex = this._maxNormalLowerBoundaryIndex();
    if (index >= maxIndex) {
      if (index === maxIndex) return 2 * Math.exp((index - (1 << this._scale)) / this._scaleFactor);
      throw new MappingError(`overflow: ${index} is > maximum lower boundary: ${maxIndex}`);
    }
    const minIndex = this._minNormalLowerBoundaryIndex();
    if (index <= minIndex) {
      if (index === minIndex) return MIN_VALUE;
      else if (index === minIndex - 1) return Math.exp((index + (1 << this._scale)) / this._scaleFactor) / 2;
      throw new MappingError(`overflow: ${index} is < minimum lower boundary: ${minIndex}`);
    }
    return Math.exp(index * this._inverseFactor);
  }
  /**
  * The scale used by this mapping
  * @returns {number}
  */
  get scale() {
    return this._scale;
  }
  _minNormalLowerBoundaryIndex() {
    return MIN_NORMAL_EXPONENT << this._scale;
  }
  _maxNormalLowerBoundaryIndex() {
    return (MAX_NORMAL_EXPONENT + 1 << this._scale) - 1;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/exponential-histogram/mapping/getMapping.mjs
var MIN_SCALE = -10;
var MAX_SCALE = 20;
var PREBUILT_MAPPINGS = Array.from({ length: 31 }, (_, i) => {
  if (i > 10) return new LogarithmMapping(i - 10);
  return new ExponentMapping(i - 10);
});
function getMapping(scale) {
  if (scale > MAX_SCALE || scale < MIN_SCALE) throw new MappingError(`expected scale >= ${MIN_SCALE} && <= ${MAX_SCALE}, got: ${scale}`);
  return PREBUILT_MAPPINGS[scale + 10];
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/ExponentialHistogram.mjs
var HighLow = class HighLow2 {
  static combine(h1, h2) {
    return new HighLow2(Math.min(h1.low, h2.low), Math.max(h1.high, h2.high));
  }
  low;
  high;
  constructor(low, high) {
    this.low = low;
    this.high = high;
  }
};
var MAX_SCALE2 = 20;
var DEFAULT_MAX_SIZE = 160;
var MIN_MAX_SIZE = 2;
var ExponentialHistogramAccumulation = class ExponentialHistogramAccumulation2 {
  startTime;
  _maxSize;
  _recordMinMax;
  _sum;
  _count;
  _zeroCount;
  _min;
  _max;
  _positive;
  _negative;
  _mapping;
  constructor(startTime, maxSize = DEFAULT_MAX_SIZE, recordMinMax = true, sum = 0, count = 0, zeroCount = 0, min = Number.POSITIVE_INFINITY, max = Number.NEGATIVE_INFINITY, positive = new Buckets(), negative = new Buckets(), mapping = getMapping(MAX_SCALE2)) {
    this.startTime = startTime;
    this._maxSize = maxSize;
    this._recordMinMax = recordMinMax;
    this._sum = sum;
    this._count = count;
    this._zeroCount = zeroCount;
    this._min = min;
    this._max = max;
    this._positive = positive;
    this._negative = negative;
    this._mapping = mapping;
    if (this._maxSize < MIN_MAX_SIZE) {
      diag.warn(`Exponential Histogram Max Size set to ${this._maxSize},                 changing to the minimum size of: ${MIN_MAX_SIZE}`);
      this._maxSize = MIN_MAX_SIZE;
    }
  }
  /**
  * record updates a histogram with a single count
  * @param {Number} value
  */
  record(value) {
    this.updateByIncrement(value, 1);
  }
  /**
  * Sets the start time for this accumulation
  * @param {HrTime} startTime
  */
  setStartTime(startTime) {
    this.startTime = startTime;
  }
  /**
  * Returns the datapoint representation of this accumulation
  * @param {HrTime} startTime
  */
  toPointValue() {
    return {
      hasMinMax: this._recordMinMax,
      min: this.min,
      max: this.max,
      sum: this.sum,
      positive: {
        offset: this.positive.offset,
        bucketCounts: this.positive.counts()
      },
      negative: {
        offset: this.negative.offset,
        bucketCounts: this.negative.counts()
      },
      count: this.count,
      scale: this.scale,
      zeroCount: this.zeroCount
    };
  }
  /**
  * @returns {Number} The sum of values recorded by this accumulation
  */
  get sum() {
    return this._sum;
  }
  /**
  * @returns {Number} The minimum value recorded by this accumulation
  */
  get min() {
    return this._min;
  }
  /**
  * @returns {Number} The maximum value recorded by this accumulation
  */
  get max() {
    return this._max;
  }
  /**
  * @returns {Number} The count of values recorded by this accumulation
  */
  get count() {
    return this._count;
  }
  /**
  * @returns {Number} The number of 0 values recorded by this accumulation
  */
  get zeroCount() {
    return this._zeroCount;
  }
  /**
  * @returns {Number} The scale used by this accumulation
  */
  get scale() {
    if (this._count === this._zeroCount) return 0;
    return this._mapping.scale;
  }
  /**
  * positive holds the positive values
  * @returns {Buckets}
  */
  get positive() {
    return this._positive;
  }
  /**
  * negative holds the negative values by their absolute value
  * @returns {Buckets}
  */
  get negative() {
    return this._negative;
  }
  /**
  * updateByIncr supports updating a histogram with a non-negative
  * increment.
  * @param value
  * @param increment
  */
  updateByIncrement(value, increment) {
    if (!Number.isFinite(value)) return;
    if (value > this._max) this._max = value;
    if (value < this._min) this._min = value;
    this._count += increment;
    if (value === 0) {
      this._zeroCount += increment;
      return;
    }
    this._sum += value * increment;
    if (value > 0) this._updateBuckets(this._positive, value, increment);
    else this._updateBuckets(this._negative, -value, increment);
  }
  /**
  * merge combines data from previous value into self
  * @param {ExponentialHistogramAccumulation} previous
  */
  merge(previous) {
    if (this._count === 0) {
      this._min = previous.min;
      this._max = previous.max;
    } else if (previous.count !== 0) {
      if (previous.min < this.min) this._min = previous.min;
      if (previous.max > this.max) this._max = previous.max;
    }
    this.startTime = previous.startTime;
    this._sum += previous.sum;
    this._count += previous.count;
    this._zeroCount += previous.zeroCount;
    const minScale = this._minScale(previous);
    this._downscale(this.scale - minScale);
    this._mergeBuckets(this.positive, previous, previous.positive, minScale);
    this._mergeBuckets(this.negative, previous, previous.negative, minScale);
  }
  /**
  * diff subtracts other from self
  * @param {ExponentialHistogramAccumulation} other
  */
  diff(other) {
    this._min = Infinity;
    this._max = -Infinity;
    this._sum -= other.sum;
    this._count -= other.count;
    this._zeroCount -= other.zeroCount;
    const minScale = this._minScale(other);
    this._downscale(this.scale - minScale);
    this._diffBuckets(this.positive, other, other.positive, minScale);
    this._diffBuckets(this.negative, other, other.negative, minScale);
  }
  /**
  * clone returns a deep copy of self
  * @returns {ExponentialHistogramAccumulation}
  */
  clone() {
    return new ExponentialHistogramAccumulation2(this.startTime, this._maxSize, this._recordMinMax, this._sum, this._count, this._zeroCount, this._min, this._max, this.positive.clone(), this.negative.clone(), this._mapping);
  }
  /**
  * _updateBuckets maps the incoming value to a bucket index for the current
  * scale. If the bucket index is outside of the range of the backing array,
  * it will rescale the backing array and update the mapping for the new scale.
  */
  _updateBuckets(buckets, value, increment) {
    let index = this._mapping.mapToIndex(value);
    let rescalingNeeded = false;
    let high = 0;
    let low = 0;
    if (buckets.length === 0) {
      buckets.indexStart = index;
      buckets.indexEnd = buckets.indexStart;
      buckets.indexBase = buckets.indexStart;
    } else if (index < buckets.indexStart && buckets.indexEnd - index >= this._maxSize) {
      rescalingNeeded = true;
      low = index;
      high = buckets.indexEnd;
    } else if (index > buckets.indexEnd && index - buckets.indexStart >= this._maxSize) {
      rescalingNeeded = true;
      low = buckets.indexStart;
      high = index;
    }
    if (rescalingNeeded) {
      const change = this._changeScale(high, low);
      this._downscale(change);
      index = this._mapping.mapToIndex(value);
    }
    this._incrementIndexBy(buckets, index, increment);
  }
  /**
  * _incrementIndexBy increments the count of the bucket specified by `index`.
  * If the index is outside of the range [buckets.indexStart, buckets.indexEnd]
  * the boundaries of the backing array will be adjusted and more buckets will
  * be added if needed.
  */
  _incrementIndexBy(buckets, index, increment) {
    if (increment === 0) return;
    if (buckets.length === 0) buckets.indexStart = buckets.indexEnd = buckets.indexBase = index;
    if (index < buckets.indexStart) {
      const span = buckets.indexEnd - index;
      if (span >= buckets.backing.length) this._grow(buckets, span + 1);
      buckets.indexStart = index;
    } else if (index > buckets.indexEnd) {
      const span = index - buckets.indexStart;
      if (span >= buckets.backing.length) this._grow(buckets, span + 1);
      buckets.indexEnd = index;
    }
    let bucketIndex = index - buckets.indexBase;
    if (bucketIndex < 0) bucketIndex += buckets.backing.length;
    buckets.incrementBucket(bucketIndex, increment);
  }
  /**
  * grow resizes the backing array by doubling in size up to maxSize.
  * This extends the array with a bunch of zeros and copies the
  * existing counts to the same position.
  */
  _grow(buckets, needed) {
    const size = buckets.backing.length;
    const bias = buckets.indexBase - buckets.indexStart;
    const oldPositiveLimit = size - bias;
    let newSize = nextGreaterSquare(needed);
    if (newSize > this._maxSize) newSize = this._maxSize;
    const newPositiveLimit = newSize - bias;
    buckets.backing.growTo(newSize, oldPositiveLimit, newPositiveLimit);
  }
  /**
  * _changeScale computes how much downscaling is needed by shifting the
  * high and low values until they are separated by no more than size.
  */
  _changeScale(high, low) {
    let change = 0;
    while (high - low >= this._maxSize) {
      high >>= 1;
      low >>= 1;
      change++;
    }
    return change;
  }
  /**
  * _downscale subtracts `change` from the current mapping scale.
  */
  _downscale(change) {
    if (change === 0) return;
    if (change < 0) throw new Error(`impossible change of scale: ${this.scale}`);
    const newScale = this._mapping.scale - change;
    this._positive.downscale(change);
    this._negative.downscale(change);
    this._mapping = getMapping(newScale);
  }
  /**
  * _minScale is used by diff and merge to compute an ideal combined scale
  */
  _minScale(other) {
    const minScale = Math.min(this.scale, other.scale);
    const highLowPos = HighLow.combine(this._highLowAtScale(this.positive, this.scale, minScale), this._highLowAtScale(other.positive, other.scale, minScale));
    const highLowNeg = HighLow.combine(this._highLowAtScale(this.negative, this.scale, minScale), this._highLowAtScale(other.negative, other.scale, minScale));
    return Math.min(minScale - this._changeScale(highLowPos.high, highLowPos.low), minScale - this._changeScale(highLowNeg.high, highLowNeg.low));
  }
  /**
  * _highLowAtScale is used by diff and merge to compute an ideal combined scale.
  */
  _highLowAtScale(buckets, currentScale, newScale) {
    if (buckets.length === 0) return new HighLow(0, -1);
    const shift = currentScale - newScale;
    return new HighLow(buckets.indexStart >> shift, buckets.indexEnd >> shift);
  }
  /**
  * _mergeBuckets translates index values from another histogram and
  * adds the values into the corresponding buckets of this histogram.
  */
  _mergeBuckets(ours, other, theirs, scale) {
    const theirOffset = theirs.offset;
    const theirChange = other.scale - scale;
    for (let i = 0; i < theirs.length; i++) this._incrementIndexBy(ours, theirOffset + i >> theirChange, theirs.at(i));
  }
  /**
  * _diffBuckets translates index values from another histogram and
  * subtracts the values in the corresponding buckets of this histogram.
  */
  _diffBuckets(ours, other, theirs, scale) {
    const theirOffset = theirs.offset;
    const theirChange = other.scale - scale;
    for (let i = 0; i < theirs.length; i++) {
      let bucketIndex = (theirOffset + i >> theirChange) - ours.indexBase;
      if (bucketIndex < 0) bucketIndex += ours.backing.length;
      ours.decrementBucket(bucketIndex, theirs.at(i));
    }
    ours.trim();
  }
};
var ExponentialHistogramAggregator = class {
  kind = 4;
  _maxSize;
  _recordMinMax;
  /**
  * @param _maxSize Maximum number of buckets for each of the positive
  *    and negative ranges, exclusive of the zero-bucket.
  * @param _recordMinMax If set to true, min and max will be recorded.
  *    Otherwise, min and max will not be recorded.
  */
  constructor(maxSize, recordMinMax) {
    this._maxSize = maxSize;
    this._recordMinMax = recordMinMax;
  }
  createAccumulation(startTime) {
    return new ExponentialHistogramAccumulation(startTime, this._maxSize, this._recordMinMax);
  }
  /**
  * Return the result of the merge of two exponential histogram accumulations.
  */
  merge(previous, delta) {
    const result = delta.clone();
    result.merge(previous);
    return result;
  }
  /**
  * Returns a new DELTA aggregation by comparing two cumulative measurements.
  */
  diff(previous, current) {
    const result = current.clone();
    result.diff(previous);
    return result;
  }
  toMetricData(descriptor, aggregationTemporality, accumulationByAttributes, endTime) {
    return {
      descriptor,
      aggregationTemporality,
      dataPointType: 1,
      dataPoints: accumulationByAttributes.map(([attributes, accumulation]) => {
        const pointValue = accumulation.toPointValue();
        const allowsNegativeValues = descriptor.type === "GAUGE" || descriptor.type === "UP_DOWN_COUNTER" || descriptor.type === "OBSERVABLE_GAUGE" || descriptor.type === "OBSERVABLE_UP_DOWN_COUNTER";
        return {
          attributes,
          startTime: accumulation.startTime,
          endTime,
          value: {
            min: pointValue.hasMinMax ? pointValue.min : void 0,
            max: pointValue.hasMinMax ? pointValue.max : void 0,
            sum: !allowsNegativeValues ? pointValue.sum : void 0,
            positive: {
              offset: pointValue.positive.offset,
              bucketCounts: pointValue.positive.bucketCounts
            },
            negative: {
              offset: pointValue.negative.offset,
              bucketCounts: pointValue.negative.bucketCounts
            },
            count: pointValue.count,
            scale: pointValue.scale,
            zeroCount: pointValue.zeroCount
          }
        };
      })
    };
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/LastValue.mjs
var LastValueAccumulation = class {
  startTime;
  _current;
  sampleTime;
  constructor(startTime, current = 0, sampleTime = [0, 0]) {
    this.startTime = startTime;
    this._current = current;
    this.sampleTime = sampleTime;
  }
  record(value) {
    this._current = value;
    this.sampleTime = millisToHrTime(Date.now());
  }
  setStartTime(startTime) {
    this.startTime = startTime;
  }
  toPointValue() {
    return this._current;
  }
};
var LastValueAggregator = class {
  kind = 2;
  createAccumulation(startTime) {
    return new LastValueAccumulation(startTime);
  }
  /**
  * Returns the result of the merge of the given accumulations.
  *
  * Return the newly captured (delta) accumulation for LastValueAggregator.
  */
  merge(previous, delta) {
    const latestAccumulation = hrTimeToMicroseconds(delta.sampleTime) >= hrTimeToMicroseconds(previous.sampleTime) ? delta : previous;
    return new LastValueAccumulation(previous.startTime, latestAccumulation.toPointValue(), latestAccumulation.sampleTime);
  }
  /**
  * Returns a new DELTA aggregation by comparing two cumulative measurements.
  *
  * A delta aggregation is not meaningful to LastValueAggregator, just return
  * the newly captured (delta) accumulation for LastValueAggregator.
  */
  diff(previous, current) {
    const latestAccumulation = hrTimeToMicroseconds(current.sampleTime) >= hrTimeToMicroseconds(previous.sampleTime) ? current : previous;
    return new LastValueAccumulation(current.startTime, latestAccumulation.toPointValue(), latestAccumulation.sampleTime);
  }
  toMetricData(descriptor, aggregationTemporality, accumulationByAttributes, endTime) {
    return {
      descriptor,
      aggregationTemporality,
      dataPointType: 2,
      dataPoints: accumulationByAttributes.map(([attributes, accumulation]) => {
        return {
          attributes,
          startTime: accumulation.startTime,
          endTime,
          value: accumulation.toPointValue()
        };
      })
    };
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/aggregator/Sum.mjs
var SumAccumulation = class {
  startTime;
  monotonic;
  _current;
  reset;
  constructor(startTime, monotonic, current = 0, reset = false) {
    this.startTime = startTime;
    this.monotonic = monotonic;
    this._current = current;
    this.reset = reset;
  }
  record(value) {
    if (this.monotonic && value < 0) return;
    this._current += value;
  }
  setStartTime(startTime) {
    this.startTime = startTime;
  }
  toPointValue() {
    return this._current;
  }
};
var SumAggregator = class {
  kind = 1;
  monotonic;
  constructor(monotonic) {
    this.monotonic = monotonic;
  }
  createAccumulation(startTime) {
    return new SumAccumulation(startTime, this.monotonic);
  }
  /**
  * Returns the result of the merge of the given accumulations.
  */
  merge(previous, delta) {
    const prevPv = previous.toPointValue();
    const deltaPv = delta.toPointValue();
    if (delta.reset) return new SumAccumulation(delta.startTime, this.monotonic, deltaPv, delta.reset);
    return new SumAccumulation(previous.startTime, this.monotonic, prevPv + deltaPv);
  }
  /**
  * Returns a new DELTA aggregation by comparing two cumulative measurements.
  */
  diff(previous, current) {
    const prevPv = previous.toPointValue();
    const currPv = current.toPointValue();
    if (this.monotonic && prevPv > currPv) return new SumAccumulation(current.startTime, this.monotonic, currPv, true);
    return new SumAccumulation(current.startTime, this.monotonic, currPv - prevPv);
  }
  toMetricData(descriptor, aggregationTemporality, accumulationByAttributes, endTime) {
    return {
      descriptor,
      aggregationTemporality,
      dataPointType: 3,
      dataPoints: accumulationByAttributes.map(([attributes, accumulation]) => {
        return {
          attributes,
          startTime: accumulation.startTime,
          endTime,
          value: accumulation.toPointValue()
        };
      }),
      isMonotonic: this.monotonic
    };
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/view/Aggregation.mjs
var DropAggregation = class DropAggregation2 {
  static DEFAULT_INSTANCE = new DropAggregator();
  createAggregator(_instrument) {
    return DropAggregation2.DEFAULT_INSTANCE;
  }
};
var SumAggregation = class SumAggregation2 {
  static MONOTONIC_INSTANCE = new SumAggregator(true);
  static NON_MONOTONIC_INSTANCE = new SumAggregator(false);
  createAggregator(instrument) {
    switch (instrument.type) {
      case "COUNTER":
      case "OBSERVABLE_COUNTER":
      case "HISTOGRAM":
        return SumAggregation2.MONOTONIC_INSTANCE;
      default:
        return SumAggregation2.NON_MONOTONIC_INSTANCE;
    }
  }
};
var LastValueAggregation = class LastValueAggregation2 {
  static DEFAULT_INSTANCE = new LastValueAggregator();
  createAggregator(_instrument) {
    return LastValueAggregation2.DEFAULT_INSTANCE;
  }
};
var HistogramAggregation = class HistogramAggregation2 {
  static DEFAULT_INSTANCE = new HistogramAggregator([
    0,
    5,
    10,
    25,
    50,
    75,
    100,
    250,
    500,
    750,
    1e3,
    2500,
    5e3,
    7500,
    1e4
  ], true);
  createAggregator(_instrument) {
    return HistogramAggregation2.DEFAULT_INSTANCE;
  }
};
var ExplicitBucketHistogramAggregation = class {
  _boundaries;
  _recordMinMax;
  /**
  * @param boundaries the bucket boundaries of the histogram aggregation
  * @param _recordMinMax If set to true, min and max will be recorded. Otherwise, min and max will not be recorded.
  */
  constructor(boundaries, recordMinMax = true) {
    if (boundaries == null) throw new Error("ExplicitBucketHistogramAggregation should be created with explicit boundaries, if a single bucket histogram is required, please pass an empty array");
    boundaries = boundaries.concat();
    boundaries = boundaries.sort((a, b) => a - b);
    const minusInfinityIndex = boundaries.lastIndexOf(-Infinity);
    let infinityIndex = boundaries.indexOf(Infinity);
    if (infinityIndex === -1) infinityIndex = void 0;
    this._boundaries = boundaries.slice(minusInfinityIndex + 1, infinityIndex);
    this._recordMinMax = recordMinMax;
  }
  createAggregator(_instrument) {
    return new HistogramAggregator(this._boundaries, this._recordMinMax);
  }
};
var ExponentialHistogramAggregation = class {
  _maxSize;
  _recordMinMax;
  constructor(maxSize = 160, recordMinMax = true) {
    this._maxSize = maxSize;
    this._recordMinMax = recordMinMax;
  }
  createAggregator(_instrument) {
    return new ExponentialHistogramAggregator(this._maxSize, this._recordMinMax);
  }
};
var DefaultAggregation = class {
  _resolve(instrument) {
    switch (instrument.type) {
      case "COUNTER":
      case "UP_DOWN_COUNTER":
      case "OBSERVABLE_COUNTER":
      case "OBSERVABLE_UP_DOWN_COUNTER":
        return SUM_AGGREGATION;
      case "GAUGE":
      case "OBSERVABLE_GAUGE":
        return LAST_VALUE_AGGREGATION;
      case "HISTOGRAM":
        if (instrument.advice.explicitBucketBoundaries) return new ExplicitBucketHistogramAggregation(instrument.advice.explicitBucketBoundaries);
        return HISTOGRAM_AGGREGATION;
    }
    diag.warn(`Unable to recognize instrument type: ${instrument.type}`);
    return DROP_AGGREGATION;
  }
  createAggregator(instrument) {
    return this._resolve(instrument).createAggregator(instrument);
  }
};
var DROP_AGGREGATION = new DropAggregation();
var SUM_AGGREGATION = new SumAggregation();
var LAST_VALUE_AGGREGATION = new LastValueAggregation();
var HISTOGRAM_AGGREGATION = new HistogramAggregation();
new ExponentialHistogramAggregation();
var DEFAULT_AGGREGATION = new DefaultAggregation();

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/view/AggregationOption.mjs
var AggregationType = /* @__PURE__ */ (function(AggregationType2) {
  AggregationType2[AggregationType2["DEFAULT"] = 0] = "DEFAULT";
  AggregationType2[AggregationType2["DROP"] = 1] = "DROP";
  AggregationType2[AggregationType2["SUM"] = 2] = "SUM";
  AggregationType2[AggregationType2["LAST_VALUE"] = 3] = "LAST_VALUE";
  AggregationType2[AggregationType2["EXPLICIT_BUCKET_HISTOGRAM"] = 4] = "EXPLICIT_BUCKET_HISTOGRAM";
  AggregationType2[AggregationType2["EXPONENTIAL_HISTOGRAM"] = 5] = "EXPONENTIAL_HISTOGRAM";
  return AggregationType2;
})({});
function toAggregation(option) {
  switch (option.type) {
    case 0:
      return DEFAULT_AGGREGATION;
    case 1:
      return DROP_AGGREGATION;
    case 2:
      return SUM_AGGREGATION;
    case 3:
      return LAST_VALUE_AGGREGATION;
    case 5: {
      const expOption = option;
      return new ExponentialHistogramAggregation(expOption.options?.maxSize, expOption.options?.recordMinMax);
    }
    case 4: {
      const expOption = option;
      if (expOption.options == null) return HISTOGRAM_AGGREGATION;
      else return new ExplicitBucketHistogramAggregation(expOption.options?.boundaries, expOption.options?.recordMinMax);
    }
    default:
      throw new Error("Unsupported Aggregation");
  }
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/export/AggregationSelector.mjs
var DEFAULT_AGGREGATION_SELECTOR = (_instrumentType) => {
  return { type: 0 };
};
var DEFAULT_AGGREGATION_TEMPORALITY_SELECTOR = (_instrumentType) => 1;

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/semconv.mjs
var ATTR_OTEL_COMPONENT_NAME2 = "otel.component.name";
var ATTR_OTEL_COMPONENT_TYPE2 = "otel.component.type";
var OTEL_COMPONENT_TYPE_VALUE_PERIODIC_METRIC_READER = "periodic_metric_reader";
var METRIC_OTEL_SDK_METRIC_READER_COLLECTION_DURATION = "otel.sdk.metric_reader.collection.duration";
var ATTR_ERROR_TYPE3 = "error.type";

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/export/MetricReaderMetrics.mjs
var componentCounter2 = /* @__PURE__ */ new Map();
var MetricReaderMetrics = class {
  collectionDuration;
  standardAttrs;
  constructor(componentType, meter) {
    const counter = componentCounter2.get(componentType) ?? 0;
    componentCounter2.set(componentType, counter + 1);
    this.standardAttrs = {
      [ATTR_OTEL_COMPONENT_TYPE2]: componentType,
      [ATTR_OTEL_COMPONENT_NAME2]: `${componentType}/${counter}`
    };
    this.collectionDuration = meter.createHistogram(METRIC_OTEL_SDK_METRIC_READER_COLLECTION_DURATION, {
      unit: "s",
      description: "The duration of the collect operation of the metric reader.",
      advice: { explicitBucketBoundaries: [] }
    });
  }
  recordCollection(durationSecs, error) {
    const attrs = error ? {
      ...this.standardAttrs,
      [ATTR_ERROR_TYPE3]: error
    } : this.standardAttrs;
    this.collectionDuration.record(durationSecs, attrs);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/version.mjs
var VERSION4 = "3.1.1";

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/export/MetricReader.mjs
var MetricReader = class {
  _shutdown = false;
  _metricProducers;
  _sdkMetricProducer;
  _selfObsMetrics;
  _aggregationTemporalitySelector;
  _aggregationSelector;
  _cardinalitySelector;
  _otelComponentType;
  constructor(options) {
    this._aggregationSelector = options?.aggregationSelector ?? DEFAULT_AGGREGATION_SELECTOR;
    this._aggregationTemporalitySelector = options?.aggregationTemporalitySelector ?? DEFAULT_AGGREGATION_TEMPORALITY_SELECTOR;
    this._metricProducers = options?.metricProducers ?? [];
    this._cardinalitySelector = options?.cardinalitySelector;
    this._otelComponentType = options?.otelComponentType ?? this.constructor.name;
    this._selfObsMetrics = new MetricReaderMetrics(this._otelComponentType, createNoopMeter());
  }
  setMetricProducer(metricProducer) {
    if (this._sdkMetricProducer) throw new Error("MetricReader can not be bound to a MeterProvider again.");
    this._sdkMetricProducer = metricProducer;
    this.onInitialized();
  }
  _setSelfObsMeterProvider(meterProvider) {
    const meter = meterProvider.getMeter("@opentelemetry/sdk-metrics", VERSION4);
    this._selfObsMetrics = new MetricReaderMetrics(this._otelComponentType, meter);
  }
  selectAggregation(instrumentType) {
    return this._aggregationSelector(instrumentType);
  }
  selectAggregationTemporality(instrumentType) {
    return this._aggregationTemporalitySelector(instrumentType);
  }
  selectCardinalityLimit(instrumentType) {
    return this._cardinalitySelector ? this._cardinalitySelector(instrumentType) : 2e3;
  }
  /**
  * Handle once the SDK has initialized this {@link MetricReader}
  * Overriding this method is optional.
  */
  onInitialized() {
  }
  async collect(options) {
    if (this._sdkMetricProducer === void 0) throw new Error("MetricReader is not bound to a MetricProducer");
    if (this._shutdown) throw new Error("MetricReader is shutdown");
    const startTime = hrTime();
    const [sdkCollectionResults, ...additionalCollectionResults] = await Promise.all([this._sdkMetricProducer.collect({ timeoutMillis: options?.timeoutMillis }), ...this._metricProducers.map((producer) => producer.collect({ timeoutMillis: options?.timeoutMillis }))]);
    const endTime = hrTime();
    const errors = sdkCollectionResults.errors.concat(additionalCollectionResults.flatMap((result) => result.errors));
    const collectDuration = hrTimeToSeconds(hrTimeDuration(startTime, endTime));
    this._selfObsMetrics.recordCollection(collectDuration, errors.length > 0 ? errors[0].name ?? "collect_error" : void 0);
    return {
      resourceMetrics: {
        resource: sdkCollectionResults.resourceMetrics.resource,
        scopeMetrics: sdkCollectionResults.resourceMetrics.scopeMetrics.concat(additionalCollectionResults.flatMap((result) => result.resourceMetrics.scopeMetrics))
      },
      errors
    };
  }
  async shutdown(options) {
    if (this._shutdown) {
      diag.error("Cannot call shutdown twice.");
      return;
    }
    if (options?.timeoutMillis == null) await this.onShutdown();
    else await callWithTimeout2(this.onShutdown(), options.timeoutMillis);
    this._shutdown = true;
  }
  async forceFlush(options) {
    if (this._shutdown) {
      diag.warn("Cannot forceFlush on already shutdown MetricReader.");
      return;
    }
    if (options?.timeoutMillis == null) {
      await this.onForceFlush();
      return;
    }
    await callWithTimeout2(this.onForceFlush(), options.timeoutMillis);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/export/MetricDataSplitter.mjs
function splitMetricData(resourceMetrics, maxExportBatchSize) {
  if (!Number.isInteger(maxExportBatchSize) || maxExportBatchSize <= 0) throw new Error("maxExportBatchSize must be a positive integer");
  const batches = [];
  let currentBatchPoints = 0;
  let currentScopeMetrics = [];
  function flush() {
    if (currentScopeMetrics.length > 0) {
      batches.push({
        resource: resourceMetrics.resource,
        scopeMetrics: currentScopeMetrics
      });
      currentScopeMetrics = [];
      currentBatchPoints = 0;
    }
  }
  for (const scopeMetric of resourceMetrics.scopeMetrics) {
    let scopeMetricCopy = null;
    for (const metric of scopeMetric.metrics) {
      const dataPoints = metric.dataPoints;
      if (dataPoints.length === 0) {
        if (!scopeMetricCopy) {
          scopeMetricCopy = {
            scope: scopeMetric.scope,
            metrics: []
          };
          currentScopeMetrics.push(scopeMetricCopy);
        }
        scopeMetricCopy.metrics.push(metric);
        continue;
      }
      let offset = 0;
      while (offset < dataPoints.length) {
        const spaceLeft = maxExportBatchSize - currentBatchPoints;
        const take = Math.min(spaceLeft, dataPoints.length - offset);
        if (!scopeMetricCopy) {
          scopeMetricCopy = {
            scope: scopeMetric.scope,
            metrics: []
          };
          currentScopeMetrics.push(scopeMetricCopy);
        }
        const metricCopy = {
          ...metric,
          dataPoints: dataPoints.slice(offset, offset + take)
        };
        scopeMetricCopy.metrics.push(metricCopy);
        offset += take;
        currentBatchPoints += take;
        if (currentBatchPoints === maxExportBatchSize) {
          flush();
          scopeMetricCopy = null;
        }
      }
    }
  }
  flush();
  return batches;
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/export/PeriodicExportingMetricReader.mjs
var PeriodicExportingMetricReader = class extends MetricReader {
  _interval;
  _exporter;
  _exportInterval;
  _exportTimeout;
  _maxExportBatchSize;
  _ongoingExportPromise = null;
  constructor(options) {
    const { exporter, exportIntervalMillis = 6e4, metricProducers, cardinalityLimits, maxExportBatchSize } = options;
    let { exportTimeoutMillis = 3e4 } = options;
    super({
      aggregationSelector: exporter.selectAggregation?.bind(exporter),
      aggregationTemporalitySelector: exporter.selectAggregationTemporality?.bind(exporter),
      otelComponentType: OTEL_COMPONENT_TYPE_VALUE_PERIODIC_METRIC_READER,
      metricProducers,
      cardinalitySelector: (instrumentType) => {
        const limits = {
          default: 2e3,
          ...cardinalityLimits
        };
        switch (instrumentType) {
          case "COUNTER":
            return limits.counter ?? limits.default;
          case "GAUGE":
            return limits.gauge ?? limits.default;
          case "HISTOGRAM":
            return limits.histogram ?? limits.default;
          case "OBSERVABLE_COUNTER":
            return limits.observableCounter ?? limits.default;
          case "OBSERVABLE_UP_DOWN_COUNTER":
            return limits.observableUpDownCounter ?? limits.default;
          case "OBSERVABLE_GAUGE":
            return limits.observableGauge ?? limits.default;
          case "UP_DOWN_COUNTER":
            return limits.upDownCounter ?? limits.default;
          default:
            return limits.default;
        }
      }
    });
    if (exportIntervalMillis <= 0) throw Error("exportIntervalMillis must be greater than 0");
    if (exportTimeoutMillis <= 0) throw Error("exportTimeoutMillis must be greater than 0");
    if (maxExportBatchSize !== void 0 && (!Number.isInteger(maxExportBatchSize) || maxExportBatchSize <= 0)) throw Error("maxExportBatchSize must be a positive integer");
    if (exportIntervalMillis < exportTimeoutMillis) {
      if ("exportIntervalMillis" in options && "exportTimeoutMillis" in options) throw Error("exportIntervalMillis must be greater than or equal to exportTimeoutMillis");
      else {
        diag.info(`Timeout of ${exportTimeoutMillis} exceeds the interval of ${exportIntervalMillis}. Clamping timeout to interval duration.`);
        exportTimeoutMillis = exportIntervalMillis;
      }
    }
    this._exportInterval = exportIntervalMillis;
    this._exportTimeout = exportTimeoutMillis;
    this._exporter = exporter;
    this._maxExportBatchSize = maxExportBatchSize;
  }
  async _runOnce() {
    try {
      await this._doRun();
    } catch (err) {
      globalErrorHandler(err);
    }
  }
  async _doRun() {
    if (this._ongoingExportPromise) {
      diag.debug("PeriodicExportingMetricReader: export already in progress, skipping");
      return;
    }
    const currentRun = async () => {
      const { resourceMetrics, errors } = await this.collect({ timeoutMillis: this._exportTimeout });
      if (errors.length > 0) diag.error("PeriodicExportingMetricReader: metrics collection errors", ...errors);
      if (resourceMetrics.resource.asyncAttributesPending) try {
        await resourceMetrics.resource.waitForAsyncAttributes?.();
      } catch (e) {
        diag.debug("Error while resolving async portion of resource: ", e);
        globalErrorHandler(e);
      }
      if (resourceMetrics.scopeMetrics.length === 0) return;
      const batches = this._maxExportBatchSize ? splitMetricData(resourceMetrics, this._maxExportBatchSize) : [resourceMetrics];
      let anyErr = null;
      for (const batch of batches) try {
        const result = await callWithTimeout2(internal._export(this._exporter, batch), this._exportTimeout);
        if (result.code !== ExportResultCode.SUCCESS) anyErr = /* @__PURE__ */ new Error(`PeriodicExportingMetricReader: metrics export failed (error ${result.error})`);
      } catch (e) {
        if (e instanceof TimeoutError3) {
          diag.error(`PeriodicExportingMetricReader: metrics export timed out after ${this._exportTimeout}ms`);
          break;
        } else {
          diag.error("PeriodicExportingMetricReader: metrics export threw error", e);
          anyErr = e instanceof Error ? e : new Error(String(e));
        }
      }
      if (anyErr) throw anyErr;
    };
    this._ongoingExportPromise = currentRun();
    try {
      await this._ongoingExportPromise;
    } finally {
      this._ongoingExportPromise = null;
    }
  }
  onInitialized() {
    this._interval = setInterval(() => {
      this._runOnce();
    }, this._exportInterval);
    unrefTimer(this._interval);
  }
  async onForceFlush() {
    await this._awaitOngoingExport();
    if (this._ongoingExportPromise) await this._awaitOngoingExport();
    else await this._runOnce();
    await this._exporter.forceFlush();
  }
  /**
  * Helper function to wait for an ongoing export to complete.
  * Errors are swallowed and handled by the original _runOnce().
  */
  async _awaitOngoingExport() {
    if (this._ongoingExportPromise) {
      diag.debug("PeriodicExportingMetricReader: export already in progress, awaiting ongoing export");
      try {
        await this._ongoingExportPromise;
      } catch {
      }
    }
  }
  async onShutdown() {
    if (this._interval) clearInterval(this._interval);
    await this.onForceFlush();
    await this._exporter.shutdown();
  }
};
function unrefTimer(timer) {
  const handle = timer;
  if (typeof handle !== "number") handle.unref?.();
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/export/ConsoleMetricExporter.mjs
var ConsoleMetricExporter = class ConsoleMetricExporter2 {
  _shutdown = false;
  _temporalitySelector;
  constructor(options) {
    this._temporalitySelector = options?.temporalitySelector ?? DEFAULT_AGGREGATION_TEMPORALITY_SELECTOR;
  }
  export(metrics2, resultCallback) {
    if (this._shutdown) {
      resultCallback({ code: ExportResultCode.FAILED });
      return;
    }
    return ConsoleMetricExporter2._sendMetrics(metrics2, resultCallback);
  }
  forceFlush() {
    return Promise.resolve();
  }
  selectAggregationTemporality(_instrumentType) {
    return this._temporalitySelector(_instrumentType);
  }
  shutdown() {
    this._shutdown = true;
    return Promise.resolve();
  }
  static _sendMetrics(metrics2, done) {
    for (const scopeMetrics of metrics2.scopeMetrics) for (const metric of scopeMetrics.metrics) console.dir({
      descriptor: metric.descriptor,
      dataPointType: metric.dataPointType,
      dataPoints: metric.dataPoints
    }, { depth: null });
    done({ code: ExportResultCode.SUCCESS });
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/view/AttributesProcessor.mjs
var NoopAttributesProcessor = class {
  process(incoming, _context) {
    return incoming;
  }
};
var MultiAttributesProcessor = class {
  _processors;
  constructor(processors) {
    this._processors = processors;
  }
  process(incoming, context2) {
    let filteredAttributes = incoming;
    for (const processor of this._processors) filteredAttributes = processor.process(filteredAttributes, context2);
    return filteredAttributes;
  }
};
function createNoopAttributesProcessor() {
  return NOOP;
}
function createMultiAttributesProcessor(processors) {
  return new MultiAttributesProcessor(processors);
}
var NOOP = new NoopAttributesProcessor();

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/view/ViewRegistry.mjs
var ViewRegistry = class {
  _registeredViews = [];
  addView(view) {
    this._registeredViews.push(view);
  }
  findViews(instrument, meter) {
    return this._registeredViews.filter((registeredView) => {
      return this._matchInstrument(registeredView.instrumentSelector, instrument) && this._matchMeter(registeredView.meterSelector, meter);
    });
  }
  _matchInstrument(selector, instrument) {
    return (selector.getType() === void 0 || instrument.type === selector.getType()) && selector.getNameFilter().match(instrument.name) && selector.getUnitFilter().match(instrument.unit);
  }
  _matchMeter(selector, meter) {
    return selector.getNameFilter().match(meter.name) && (meter.version === void 0 || selector.getVersionFilter().match(meter.version)) && (meter.schemaUrl === void 0 || selector.getSchemaUrlFilter().match(meter.schemaUrl));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/InstrumentDescriptor.mjs
function createInstrumentDescriptor(name, type, options) {
  if (!isValidName(name)) diag.warn(`Invalid metric name: "${name}". The metric name should be a ASCII string with a length no greater than 255 characters.`);
  return {
    name,
    type,
    description: options?.description ?? "",
    unit: options?.unit ?? "",
    valueType: options?.valueType ?? ValueType.DOUBLE,
    advice: options?.advice ?? {}
  };
}
function createInstrumentDescriptorWithView(view, instrument) {
  return {
    name: view.name ?? instrument.name,
    description: view.description ?? instrument.description,
    type: instrument.type,
    unit: instrument.unit,
    valueType: instrument.valueType,
    advice: instrument.advice
  };
}
function isDescriptorCompatibleWith(descriptor, otherDescriptor) {
  return equalsCaseInsensitive(descriptor.name, otherDescriptor.name) && descriptor.unit === otherDescriptor.unit && descriptor.type === otherDescriptor.type && descriptor.valueType === otherDescriptor.valueType;
}
var NAME_REGEXP = /^[a-z][a-z0-9_.\-/]{0,254}$/i;
function isValidName(name) {
  return NAME_REGEXP.test(name);
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/Instruments.mjs
var SyncInstrument = class {
  _writableMetricStorage;
  _descriptor;
  constructor(writableMetricStorage, descriptor) {
    this._writableMetricStorage = writableMetricStorage;
    this._descriptor = descriptor;
  }
  _record(value, attributes = {}, context2) {
    if (typeof value !== "number") {
      diag.warn(`non-number value provided to metric ${this._descriptor.name}: ${value}`);
      return;
    }
    if (this._descriptor.valueType === ValueType.INT && !Number.isInteger(value)) {
      diag.warn(`INT value type cannot accept a floating-point value for ${this._descriptor.name}, ignoring the fractional digits.`);
      value = Math.trunc(value);
      if (!Number.isInteger(value)) return;
    }
    this._writableMetricStorage.record(value, attributes, context2, Date.now());
  }
};
var UpDownCounterInstrument = class extends SyncInstrument {
  /**
  * Increment value of counter by the input. Inputs may be negative.
  */
  add(value, attributes, ctx) {
    this._record(value, attributes, ctx);
  }
};
var CounterInstrument = class extends SyncInstrument {
  /**
  * Increment value of counter by the input. Inputs may not be negative.
  */
  add(value, attributes, ctx) {
    if (value < 0) {
      diag.warn(`negative value provided to counter ${this._descriptor.name}: ${value}`);
      return;
    }
    this._record(value, attributes, ctx);
  }
};
var GaugeInstrument = class extends SyncInstrument {
  /**
  * Records a measurement.
  */
  record(value, attributes, ctx) {
    this._record(value, attributes, ctx);
  }
};
var HistogramInstrument = class extends SyncInstrument {
  /**
  * Records a measurement. Value of the measurement must not be negative.
  */
  record(value, attributes, ctx) {
    if (value < 0) {
      diag.warn(`negative value provided to histogram ${this._descriptor.name}: ${value}`);
      return;
    }
    this._record(value, attributes, ctx);
  }
};
var ObservableInstrument = class {
  /** @internal */
  _metricStorages;
  /** @internal */
  _descriptor;
  _observableRegistry;
  constructor(descriptor, metricStorages, observableRegistry) {
    this._descriptor = descriptor;
    this._metricStorages = metricStorages;
    this._observableRegistry = observableRegistry;
  }
  /**
  * @see {Observable.addCallback}
  */
  addCallback(callback) {
    this._observableRegistry.addCallback(callback, this);
  }
  /**
  * @see {Observable.removeCallback}
  */
  removeCallback(callback) {
    this._observableRegistry.removeCallback(callback, this);
  }
};
var ObservableCounterInstrument = class extends ObservableInstrument {
};
var ObservableGaugeInstrument = class extends ObservableInstrument {
};
var ObservableUpDownCounterInstrument = class extends ObservableInstrument {
};
function isObservableInstrument(it) {
  return it instanceof ObservableInstrument;
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/Meter.mjs
var Meter = class {
  _meterSharedState;
  constructor(meterSharedState) {
    this._meterSharedState = meterSharedState;
  }
  /**
  * Create a {@link Gauge} instrument.
  */
  createGauge(name, options) {
    const descriptor = createInstrumentDescriptor(name, "GAUGE", options);
    const storage = this._meterSharedState.registerMetricStorage(descriptor);
    return new GaugeInstrument(storage, descriptor);
  }
  /**
  * Create a {@link Histogram} instrument.
  */
  createHistogram(name, options) {
    const descriptor = createInstrumentDescriptor(name, "HISTOGRAM", options);
    const storage = this._meterSharedState.registerMetricStorage(descriptor);
    return new HistogramInstrument(storage, descriptor);
  }
  /**
  * Create a {@link Counter} instrument.
  */
  createCounter(name, options) {
    const descriptor = createInstrumentDescriptor(name, "COUNTER", options);
    const storage = this._meterSharedState.registerMetricStorage(descriptor);
    return new CounterInstrument(storage, descriptor);
  }
  /**
  * Create a {@link UpDownCounter} instrument.
  */
  createUpDownCounter(name, options) {
    const descriptor = createInstrumentDescriptor(name, "UP_DOWN_COUNTER", options);
    const storage = this._meterSharedState.registerMetricStorage(descriptor);
    return new UpDownCounterInstrument(storage, descriptor);
  }
  /**
  * Create a {@link ObservableGauge} instrument.
  */
  createObservableGauge(name, options) {
    const descriptor = createInstrumentDescriptor(name, "OBSERVABLE_GAUGE", options);
    const storages = this._meterSharedState.registerAsyncMetricStorage(descriptor);
    return new ObservableGaugeInstrument(descriptor, storages, this._meterSharedState.observableRegistry);
  }
  /**
  * Create a {@link ObservableCounter} instrument.
  */
  createObservableCounter(name, options) {
    const descriptor = createInstrumentDescriptor(name, "OBSERVABLE_COUNTER", options);
    const storages = this._meterSharedState.registerAsyncMetricStorage(descriptor);
    return new ObservableCounterInstrument(descriptor, storages, this._meterSharedState.observableRegistry);
  }
  /**
  * Create a {@link ObservableUpDownCounter} instrument.
  */
  createObservableUpDownCounter(name, options) {
    const descriptor = createInstrumentDescriptor(name, "OBSERVABLE_UP_DOWN_COUNTER", options);
    const storages = this._meterSharedState.registerAsyncMetricStorage(descriptor);
    return new ObservableUpDownCounterInstrument(descriptor, storages, this._meterSharedState.observableRegistry);
  }
  /**
  * @see {@link Meter.addBatchObservableCallback}
  */
  addBatchObservableCallback(callback, observables) {
    this._meterSharedState.observableRegistry.addBatchCallback(callback, observables);
  }
  /**
  * @see {@link Meter.removeBatchObservableCallback}
  */
  removeBatchObservableCallback(callback, observables) {
    this._meterSharedState.observableRegistry.removeBatchCallback(callback, observables);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/MetricStorage.mjs
var MetricStorage = class {
  _instrumentDescriptor;
  constructor(instrumentDescriptor) {
    this._instrumentDescriptor = instrumentDescriptor;
  }
  getInstrumentDescriptor() {
    return this._instrumentDescriptor;
  }
  updateDescription(description) {
    this._instrumentDescriptor = createInstrumentDescriptor(this._instrumentDescriptor.name, this._instrumentDescriptor.type, {
      description,
      valueType: this._instrumentDescriptor.valueType,
      unit: this._instrumentDescriptor.unit,
      advice: this._instrumentDescriptor.advice
    });
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/HashMap.mjs
var HashMap = class {
  _valueMap = /* @__PURE__ */ new Map();
  _keyMap = /* @__PURE__ */ new Map();
  _hash;
  constructor(hash) {
    this._hash = hash;
  }
  get(key, hashCode) {
    hashCode ??= this._hash(key);
    return this._valueMap.get(hashCode);
  }
  getOrDefault(key, defaultFactory) {
    const hash = this._hash(key);
    if (this._valueMap.has(hash)) return this._valueMap.get(hash);
    const val = defaultFactory();
    if (!this._keyMap.has(hash)) this._keyMap.set(hash, key);
    this._valueMap.set(hash, val);
    return val;
  }
  set(key, value, hashCode) {
    hashCode ??= this._hash(key);
    if (!this._keyMap.has(hashCode)) this._keyMap.set(hashCode, key);
    this._valueMap.set(hashCode, value);
  }
  has(key, hashCode) {
    hashCode ??= this._hash(key);
    return this._valueMap.has(hashCode);
  }
  *keys() {
    const keyIterator = this._keyMap.entries();
    let next = keyIterator.next();
    while (next.done !== true) {
      yield [next.value[1], next.value[0]];
      next = keyIterator.next();
    }
  }
  *entries() {
    const valueIterator = this._valueMap.entries();
    let next = valueIterator.next();
    while (next.done !== true) {
      yield [
        this._keyMap.get(next.value[0]),
        next.value[1],
        next.value[0]
      ];
      next = valueIterator.next();
    }
  }
  get size() {
    return this._valueMap.size;
  }
};
var AttributeHashMap = class extends HashMap {
  constructor() {
    super(hashAttributes);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/DeltaMetricProcessor.mjs
var DeltaMetricProcessor = class {
  _activeCollectionStorage = new AttributeHashMap();
  _cumulativeMemoStorage = new AttributeHashMap();
  _cardinalityLimit;
  _overflowAttributes = { "otel.metric.overflow": true };
  _overflowHashCode;
  _aggregator;
  constructor(aggregator, aggregationCardinalityLimit) {
    this._aggregator = aggregator;
    this._cardinalityLimit = (aggregationCardinalityLimit ?? 2e3) - 1;
    this._overflowHashCode = hashAttributes(this._overflowAttributes);
  }
  record(value, attributes, collectionTime) {
    let accumulation = this._activeCollectionStorage.get(attributes);
    if (!accumulation) {
      const hrTime2 = millisToHrTime(collectionTime);
      if (this._activeCollectionStorage.size >= this._cardinalityLimit) {
        this._activeCollectionStorage.getOrDefault(this._overflowAttributes, () => this._aggregator.createAccumulation(hrTime2))?.record(value);
        return;
      }
      accumulation = this._aggregator.createAccumulation(hrTime2);
      this._activeCollectionStorage.set(attributes, accumulation);
    }
    accumulation?.record(value);
  }
  batchCumulate(measurements, collectionTime) {
    for (const [originalAttributes, value, originalHashCode] of measurements.entries()) {
      let attributes = originalAttributes;
      let hashCode = originalHashCode;
      const accumulation = this._aggregator.createAccumulation(collectionTime);
      accumulation?.record(value);
      let delta = accumulation;
      if (this._cumulativeMemoStorage.has(attributes, hashCode)) {
        const previous = this._cumulativeMemoStorage.get(attributes, hashCode);
        delta = this._aggregator.diff(previous, accumulation);
      } else if (this._cumulativeMemoStorage.size >= this._cardinalityLimit) {
        attributes = this._overflowAttributes;
        hashCode = this._overflowHashCode;
        if (this._cumulativeMemoStorage.has(attributes, hashCode)) {
          const previous = this._cumulativeMemoStorage.get(attributes, hashCode);
          delta = this._aggregator.diff(previous, accumulation);
        }
      }
      if (this._activeCollectionStorage.has(attributes, hashCode)) {
        const active = this._activeCollectionStorage.get(attributes, hashCode);
        delta = this._aggregator.merge(active, delta);
      }
      this._cumulativeMemoStorage.set(attributes, accumulation, hashCode);
      this._activeCollectionStorage.set(attributes, delta, hashCode);
    }
  }
  /**
  * Returns a collection of delta metrics. Start time is the when first
  * time event collected.
  */
  collect() {
    const unreportedDelta = this._activeCollectionStorage;
    this._activeCollectionStorage = new AttributeHashMap();
    return unreportedDelta;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/TemporalMetricProcessor.mjs
var TemporalMetricProcessor = class TemporalMetricProcessor2 {
  _aggregator;
  _unreportedAccumulations = /* @__PURE__ */ new Map();
  _reportHistory = /* @__PURE__ */ new Map();
  constructor(aggregator, collectorHandles) {
    this._aggregator = aggregator;
    collectorHandles.forEach((handle) => {
      this._unreportedAccumulations.set(handle, []);
    });
  }
  /**
  * Builds the {@link MetricData} streams to report against a specific MetricCollector.
  * @param collector The information of the MetricCollector.
  * @param collectors The registered collectors.
  * @param instrumentDescriptor The instrumentation descriptor that these metrics generated with.
  * @param currentAccumulations The current accumulation of metric data from instruments.
  * @param collectionTime The current collection timestamp.
  * @returns The {@link MetricData} points or `null`.
  */
  buildMetrics(collector, instrumentDescriptor, currentAccumulations, collectionTime) {
    this._stashAccumulations(currentAccumulations);
    const unreportedAccumulations = this._getMergedUnreportedAccumulations(collector);
    let result = unreportedAccumulations;
    let aggregationTemporality;
    if (this._reportHistory.has(collector)) {
      const last = this._reportHistory.get(collector);
      const lastCollectionTime = last.collectionTime;
      aggregationTemporality = last.aggregationTemporality;
      if (aggregationTemporality === 1) result = TemporalMetricProcessor2.merge(last.accumulations, unreportedAccumulations, this._aggregator);
      else result = TemporalMetricProcessor2.calibrateStartTime(last.accumulations, unreportedAccumulations, lastCollectionTime);
    } else aggregationTemporality = collector.selectAggregationTemporality(instrumentDescriptor.type);
    this._reportHistory.set(collector, {
      accumulations: result,
      collectionTime,
      aggregationTemporality
    });
    const accumulationRecords = AttributesMapToAccumulationRecords(result);
    if (accumulationRecords.length === 0) return;
    return this._aggregator.toMetricData(instrumentDescriptor, aggregationTemporality, accumulationRecords, collectionTime);
  }
  _stashAccumulations(currentAccumulation) {
    const registeredCollectors = this._unreportedAccumulations.keys();
    for (const collector of registeredCollectors) {
      let stash = this._unreportedAccumulations.get(collector);
      if (stash === void 0) {
        stash = [];
        this._unreportedAccumulations.set(collector, stash);
      }
      stash.push(currentAccumulation);
    }
  }
  _getMergedUnreportedAccumulations(collector) {
    let result = new AttributeHashMap();
    const unreportedList = this._unreportedAccumulations.get(collector);
    this._unreportedAccumulations.set(collector, []);
    if (unreportedList === void 0) return result;
    for (const it of unreportedList) result = TemporalMetricProcessor2.merge(result, it, this._aggregator);
    return result;
  }
  static merge(last, current, aggregator) {
    const result = last;
    const iterator = current.entries();
    let next = iterator.next();
    while (next.done !== true) {
      const [key, record, hash] = next.value;
      if (last.has(key, hash)) {
        const lastAccumulation = last.get(key, hash);
        const accumulation = aggregator.merge(lastAccumulation, record);
        result.set(key, accumulation, hash);
      } else result.set(key, record, hash);
      next = iterator.next();
    }
    return result;
  }
  /**
  * Calibrate the reported metric streams' startTime to lastCollectionTime. Leaves
  * the new stream to be the initial observation time unchanged.
  */
  static calibrateStartTime(last, current, lastCollectionTime) {
    for (const [key, hash] of last.keys()) current.get(key, hash)?.setStartTime(lastCollectionTime);
    return current;
  }
};
function AttributesMapToAccumulationRecords(map) {
  return Array.from(map.entries());
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/AsyncMetricStorage.mjs
var AsyncMetricStorage = class extends MetricStorage {
  _aggregationCardinalityLimit;
  _deltaMetricStorage;
  _temporalMetricStorage;
  _attributesProcessor;
  constructor(_instrumentDescriptor, aggregator, attributesProcessor, collectorHandles, aggregationCardinalityLimit) {
    super(_instrumentDescriptor);
    this._aggregationCardinalityLimit = aggregationCardinalityLimit;
    this._deltaMetricStorage = new DeltaMetricProcessor(aggregator, this._aggregationCardinalityLimit);
    this._temporalMetricStorage = new TemporalMetricProcessor(aggregator, collectorHandles);
    this._attributesProcessor = attributesProcessor;
  }
  record(measurements, observationTime) {
    if (this._attributesProcessor === void 0) {
      this._deltaMetricStorage.batchCumulate(measurements, observationTime);
      return;
    }
    const processed = new AttributeHashMap();
    for (const [attributes, value] of measurements.entries()) processed.set(this._attributesProcessor.process(attributes), value);
    this._deltaMetricStorage.batchCumulate(processed, observationTime);
  }
  /**
  * Collects the metrics from this storage. The ObservableCallback is invoked
  * during the collection.
  *
  * Note: This is a stateful operation and may reset any interval-related
  * state for the MetricCollector.
  */
  collect(collector, collectionTime) {
    const accumulations = this._deltaMetricStorage.collect();
    return this._temporalMetricStorage.buildMetrics(collector, this._instrumentDescriptor, accumulations, collectionTime);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/view/RegistrationConflicts.mjs
function getIncompatibilityDetails(existing, otherDescriptor) {
  let incompatibility = "";
  if (existing.unit !== otherDescriptor.unit) incompatibility += `	- Unit '${existing.unit}' does not match '${otherDescriptor.unit}'
`;
  if (existing.type !== otherDescriptor.type) incompatibility += `	- Type '${existing.type}' does not match '${otherDescriptor.type}'
`;
  if (existing.valueType !== otherDescriptor.valueType) incompatibility += `	- Value Type '${existing.valueType}' does not match '${otherDescriptor.valueType}'
`;
  if (existing.description !== otherDescriptor.description) incompatibility += `	- Description '${existing.description}' does not match '${otherDescriptor.description}'
`;
  return incompatibility;
}
function getValueTypeConflictResolutionRecipe(existing, otherDescriptor) {
  return `	- use valueType '${existing.valueType}' on instrument creation or use an instrument name other than '${otherDescriptor.name}'`;
}
function getUnitConflictResolutionRecipe(existing, otherDescriptor) {
  return `	- use unit '${existing.unit}' on instrument creation or use an instrument name other than '${otherDescriptor.name}'`;
}
function getTypeConflictResolutionRecipe(existing, otherDescriptor) {
  const selector = {
    name: otherDescriptor.name,
    type: otherDescriptor.type,
    unit: otherDescriptor.unit
  };
  const selectorString = JSON.stringify(selector);
  return `	- create a new view with a name other than '${existing.name}' and InstrumentSelector '${selectorString}'`;
}
function getDescriptionResolutionRecipe(existing, otherDescriptor) {
  const selector = {
    name: otherDescriptor.name,
    type: otherDescriptor.type,
    unit: otherDescriptor.unit
  };
  const selectorString = JSON.stringify(selector);
  return `	- create a new view with a name other than '${existing.name}' and InstrumentSelector '${selectorString}'
    	- OR - create a new view with the name ${existing.name} and description '${existing.description}' and InstrumentSelector ${selectorString}
    	- OR - create a new view with the name ${otherDescriptor.name} and description '${existing.description}' and InstrumentSelector ${selectorString}`;
}
function getConflictResolutionRecipe(existing, otherDescriptor) {
  if (existing.valueType !== otherDescriptor.valueType) return getValueTypeConflictResolutionRecipe(existing, otherDescriptor);
  if (existing.unit !== otherDescriptor.unit) return getUnitConflictResolutionRecipe(existing, otherDescriptor);
  if (existing.type !== otherDescriptor.type) return getTypeConflictResolutionRecipe(existing, otherDescriptor);
  if (existing.description !== otherDescriptor.description) return getDescriptionResolutionRecipe(existing, otherDescriptor);
  return "";
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/MetricStorageRegistry.mjs
var MetricStorageRegistry = class MetricStorageRegistry2 {
  _sharedRegistry = /* @__PURE__ */ new Map();
  _perCollectorRegistry = /* @__PURE__ */ new Map();
  static create() {
    return new MetricStorageRegistry2();
  }
  getStorages(collector) {
    let storages = [];
    for (const metricStorages of this._sharedRegistry.values()) storages = storages.concat(metricStorages);
    const perCollectorStorages = this._perCollectorRegistry.get(collector);
    if (perCollectorStorages != null) for (const metricStorages of perCollectorStorages.values()) storages = storages.concat(metricStorages);
    return storages;
  }
  register(storage) {
    this._registerStorage(storage, this._sharedRegistry);
  }
  registerForCollector(collector, storage) {
    let storageMap = this._perCollectorRegistry.get(collector);
    if (storageMap == null) {
      storageMap = /* @__PURE__ */ new Map();
      this._perCollectorRegistry.set(collector, storageMap);
    }
    this._registerStorage(storage, storageMap);
  }
  findOrUpdateCompatibleStorage(expectedDescriptor) {
    const storages = this._sharedRegistry.get(expectedDescriptor.name);
    if (storages === void 0) return null;
    return this._findOrUpdateCompatibleStorage(expectedDescriptor, storages);
  }
  findOrUpdateCompatibleCollectorStorage(collector, expectedDescriptor) {
    const storageMap = this._perCollectorRegistry.get(collector);
    if (storageMap === void 0) return null;
    const storages = storageMap.get(expectedDescriptor.name);
    if (storages === void 0) return null;
    return this._findOrUpdateCompatibleStorage(expectedDescriptor, storages);
  }
  _registerStorage(storage, storageMap) {
    const descriptor = storage.getInstrumentDescriptor();
    const storages = storageMap.get(descriptor.name);
    if (storages === void 0) {
      storageMap.set(descriptor.name, [storage]);
      return;
    }
    storages.push(storage);
  }
  _findOrUpdateCompatibleStorage(expectedDescriptor, existingStorages) {
    let compatibleStorage = null;
    for (const existingStorage of existingStorages) {
      const existingDescriptor = existingStorage.getInstrumentDescriptor();
      if (isDescriptorCompatibleWith(existingDescriptor, expectedDescriptor)) {
        if (existingDescriptor.description !== expectedDescriptor.description) {
          if (expectedDescriptor.description.length > existingDescriptor.description.length) existingStorage.updateDescription(expectedDescriptor.description);
          diag.warn("A view or instrument with the name ", expectedDescriptor.name, " has already been registered, but has a different description and is incompatible with another registered view.\n", "Details:\n", getIncompatibilityDetails(existingDescriptor, expectedDescriptor), "The longer description will be used.\nTo resolve the conflict:", getConflictResolutionRecipe(existingDescriptor, expectedDescriptor));
        }
        compatibleStorage = existingStorage;
      } else diag.warn("A view or instrument with the name ", expectedDescriptor.name, " has already been registered and is incompatible with another registered view.\n", "Details:\n", getIncompatibilityDetails(existingDescriptor, expectedDescriptor), "To resolve the conflict:\n", getConflictResolutionRecipe(existingDescriptor, expectedDescriptor));
    }
    return compatibleStorage;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/MultiWritableMetricStorage.mjs
var MultiMetricStorage = class {
  _backingStorages;
  hasAttributeProcessor;
  constructor(backingStorages) {
    this._backingStorages = backingStorages;
    this.hasAttributeProcessor = backingStorages.some((s) => s.hasAttributeProcessor);
  }
  record(value, attributes, context$1, recordTime) {
    if (this.hasAttributeProcessor && context$1 === void 0) context$1 = context.active();
    const storages = this._backingStorages;
    for (let i = 0; i < storages.length; i++) storages[i].record(value, attributes, context$1, recordTime);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/ObservableResult.mjs
var ObservableResultImpl = class {
  /**
  * @internal
  */
  _buffer = new AttributeHashMap();
  _instrumentName;
  _valueType;
  constructor(instrumentName, valueType) {
    this._instrumentName = instrumentName;
    this._valueType = valueType;
  }
  /**
  * Observe a measurement of the value associated with the given attributes.
  */
  observe(value, attributes = {}) {
    if (typeof value !== "number") {
      diag.warn(`non-number value provided to metric ${this._instrumentName}: ${value}`);
      return;
    }
    if (this._valueType === ValueType.INT && !Number.isInteger(value)) {
      diag.warn(`INT value type cannot accept a floating-point value for ${this._instrumentName}, ignoring the fractional digits.`);
      value = Math.trunc(value);
      if (!Number.isInteger(value)) return;
    }
    this._buffer.set(attributes, value);
  }
};
var BatchObservableResultImpl = class {
  /**
  * @internal
  */
  _buffer = /* @__PURE__ */ new Map();
  /**
  * Observe a measurement of the value associated with the given attributes.
  */
  observe(metric, value, attributes = {}) {
    if (!isObservableInstrument(metric)) return;
    let map = this._buffer.get(metric);
    if (map == null) {
      map = new AttributeHashMap();
      this._buffer.set(metric, map);
    }
    if (typeof value !== "number") {
      diag.warn(`non-number value provided to metric ${metric._descriptor.name}: ${value}`);
      return;
    }
    if (metric._descriptor.valueType === ValueType.INT && !Number.isInteger(value)) {
      diag.warn(`INT value type cannot accept a floating-point value for ${metric._descriptor.name}, ignoring the fractional digits.`);
      value = Math.trunc(value);
      if (!Number.isInteger(value)) return;
    }
    map.set(attributes, value);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/ObservableRegistry.mjs
var ObservableRegistry = class {
  _callbacks = [];
  _batchCallbacks = [];
  addCallback(callback, instrument) {
    if (this._findCallback(callback, instrument) >= 0) return;
    this._callbacks.push({
      callback,
      instrument
    });
  }
  removeCallback(callback, instrument) {
    const idx = this._findCallback(callback, instrument);
    if (idx < 0) return;
    this._callbacks.splice(idx, 1);
  }
  addBatchCallback(callback, instruments) {
    const observableInstruments = new Set(instruments.filter(isObservableInstrument));
    if (observableInstruments.size === 0) {
      diag.error("BatchObservableCallback is not associated with valid instruments", instruments);
      return;
    }
    if (this._findBatchCallback(callback, observableInstruments) >= 0) return;
    this._batchCallbacks.push({
      callback,
      instruments: observableInstruments
    });
  }
  removeBatchCallback(callback, instruments) {
    const observableInstruments = new Set(instruments.filter(isObservableInstrument));
    const idx = this._findBatchCallback(callback, observableInstruments);
    if (idx < 0) return;
    this._batchCallbacks.splice(idx, 1);
  }
  /**
  * @returns a promise of rejected reasons for invoking callbacks.
  */
  async observe(collectionTime, timeoutMillis) {
    const callbackFutures = this._observeCallbacks(collectionTime, timeoutMillis);
    const batchCallbackFutures = this._observeBatchCallbacks(collectionTime, timeoutMillis);
    return (await Promise.allSettled([...callbackFutures, ...batchCallbackFutures])).filter((result) => result.status === "rejected").map((result) => result.reason);
  }
  _observeCallbacks(observationTime, timeoutMillis) {
    return this._callbacks.map(async ({ callback, instrument }) => {
      const observableResult = new ObservableResultImpl(instrument._descriptor.name, instrument._descriptor.valueType);
      let callPromise = Promise.resolve(callback(observableResult));
      if (timeoutMillis != null) callPromise = callWithTimeout2(callPromise, timeoutMillis);
      await callPromise;
      instrument._metricStorages.forEach((metricStorage) => {
        metricStorage.record(observableResult._buffer, observationTime);
      });
    });
  }
  _observeBatchCallbacks(observationTime, timeoutMillis) {
    return this._batchCallbacks.map(async ({ callback, instruments }) => {
      const observableResult = new BatchObservableResultImpl();
      let callPromise = Promise.resolve(callback(observableResult));
      if (timeoutMillis != null) callPromise = callWithTimeout2(callPromise, timeoutMillis);
      await callPromise;
      instruments.forEach((instrument) => {
        const buffer = observableResult._buffer.get(instrument);
        if (buffer == null) return;
        instrument._metricStorages.forEach((metricStorage) => {
          metricStorage.record(buffer, observationTime);
        });
      });
    });
  }
  _findCallback(callback, instrument) {
    return this._callbacks.findIndex((record) => {
      return record.callback === callback && record.instrument === instrument;
    });
  }
  _findBatchCallback(callback, instruments) {
    return this._batchCallbacks.findIndex((record) => {
      return record.callback === callback && setEquals(record.instruments, instruments);
    });
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/SyncMetricStorage.mjs
var SyncMetricStorage = class extends MetricStorage {
  _aggregationCardinalityLimit;
  _deltaMetricStorage;
  _temporalMetricStorage;
  _attributesProcessor;
  constructor(instrumentDescriptor, aggregator, attributesProcessor, collectorHandles, aggregationCardinalityLimit) {
    super(instrumentDescriptor);
    this._aggregationCardinalityLimit = aggregationCardinalityLimit;
    this._deltaMetricStorage = new DeltaMetricProcessor(aggregator, this._aggregationCardinalityLimit);
    this._temporalMetricStorage = new TemporalMetricProcessor(aggregator, collectorHandles);
    this._attributesProcessor = attributesProcessor;
    this.hasAttributeProcessor = attributesProcessor !== void 0;
  }
  hasAttributeProcessor;
  record(value, attributes, context$1, recordTime) {
    if (this._attributesProcessor !== void 0) attributes = this._attributesProcessor.process(attributes, context$1 ?? context.active());
    this._deltaMetricStorage.record(value, attributes, recordTime);
  }
  /**
  * Collects the metrics from this storage.
  *
  * Note: This is a stateful operation and may reset any interval-related
  * state for the MetricCollector.
  */
  collect(collector, collectionTime) {
    const accumulations = this._deltaMetricStorage.collect();
    return this._temporalMetricStorage.buildMetrics(collector, this._instrumentDescriptor, accumulations, collectionTime);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/MeterSharedState.mjs
var MeterSharedState = class {
  metricStorageRegistry = new MetricStorageRegistry();
  observableRegistry = new ObservableRegistry();
  meter;
  _meterProviderSharedState;
  _instrumentationScope;
  constructor(meterProviderSharedState, instrumentationScope) {
    this.meter = new Meter(this);
    this._meterProviderSharedState = meterProviderSharedState;
    this._instrumentationScope = instrumentationScope;
  }
  registerMetricStorage(descriptor) {
    const storages = this._registerMetricStorage(descriptor, SyncMetricStorage);
    if (storages.length === 1) return storages[0];
    return new MultiMetricStorage(storages);
  }
  registerAsyncMetricStorage(descriptor) {
    return this._registerMetricStorage(descriptor, AsyncMetricStorage);
  }
  /**
  * @param collector opaque handle of {@link MetricCollector} which initiated the collection.
  * @param collectionTime the HrTime at which the collection was initiated.
  * @param options options for collection.
  * @returns the list of metric data collected.
  */
  async collect(collector, collectionTime, options) {
    const errors = await this.observableRegistry.observe(collectionTime, options?.timeoutMillis);
    const storages = this.metricStorageRegistry.getStorages(collector);
    if (storages.length === 0) return null;
    const metricDataList = [];
    storages.forEach((metricStorage) => {
      const metricData = metricStorage.collect(collector, collectionTime);
      if (metricData != null) metricDataList.push(metricData);
    });
    if (metricDataList.length === 0) return { errors };
    return {
      scopeMetrics: {
        scope: this._instrumentationScope,
        metrics: metricDataList
      },
      errors
    };
  }
  _registerMetricStorage(descriptor, MetricStorageType) {
    let storages = this._meterProviderSharedState.viewRegistry.findViews(descriptor, this._instrumentationScope).map((view) => {
      const viewDescriptor = createInstrumentDescriptorWithView(view, descriptor);
      const compatibleStorage = this.metricStorageRegistry.findOrUpdateCompatibleStorage(viewDescriptor);
      if (compatibleStorage != null) return compatibleStorage;
      const viewStorage = new MetricStorageType(viewDescriptor, view.aggregation.createAggregator(viewDescriptor), view.attributesProcessor, this._meterProviderSharedState.metricCollectors, view.aggregationCardinalityLimit);
      this.metricStorageRegistry.register(viewStorage);
      return viewStorage;
    });
    if (storages.length === 0) {
      const collectorStorages = this._meterProviderSharedState.selectAggregations(descriptor.type).map(([collector, aggregation]) => {
        const compatibleStorage = this.metricStorageRegistry.findOrUpdateCompatibleCollectorStorage(collector, descriptor);
        if (compatibleStorage != null) return compatibleStorage;
        const aggregator = aggregation.createAggregator(descriptor);
        const cardinalityLimit = collector.selectCardinalityLimit(descriptor.type);
        const storage = new MetricStorageType(descriptor, aggregator, void 0, [collector], cardinalityLimit);
        this.metricStorageRegistry.registerForCollector(collector, storage);
        return storage;
      });
      storages = storages.concat(collectorStorages);
    }
    return storages;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/MeterProviderSharedState.mjs
var MeterProviderSharedState = class {
  viewRegistry = new ViewRegistry();
  metricCollectors = [];
  meterSharedStates = /* @__PURE__ */ new Map();
  resource;
  constructor(resource) {
    this.resource = resource;
  }
  getMeterSharedState(instrumentationScope) {
    const id = instrumentationScopeId(instrumentationScope);
    let meterSharedState = this.meterSharedStates.get(id);
    if (meterSharedState == null) {
      meterSharedState = new MeterSharedState(this, instrumentationScope);
      this.meterSharedStates.set(id, meterSharedState);
    }
    return meterSharedState;
  }
  selectAggregations(instrumentType) {
    const result = [];
    for (const collector of this.metricCollectors) result.push([collector, toAggregation(collector.selectAggregation(instrumentType))]);
    return result;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/state/MetricCollector.mjs
var MetricCollector = class {
  _sharedState;
  _metricReader;
  constructor(sharedState, metricReader) {
    this._sharedState = sharedState;
    this._metricReader = metricReader;
  }
  async collect(options) {
    const collectionTime = millisToHrTime(Date.now());
    const scopeMetrics = [];
    const errors = [];
    const meterCollectionPromises = Array.from(this._sharedState.meterSharedStates.values()).map(async (meterSharedState) => {
      const current = await meterSharedState.collect(this, collectionTime, options);
      if (current?.scopeMetrics != null) scopeMetrics.push(current.scopeMetrics);
      if (current?.errors != null) errors.push(...current.errors);
    });
    await Promise.all(meterCollectionPromises);
    return {
      resourceMetrics: {
        resource: this._sharedState.resource,
        scopeMetrics
      },
      errors
    };
  }
  /**
  * Delegates for MetricReader.forceFlush.
  */
  async forceFlush(options) {
    await this._metricReader.forceFlush(options);
  }
  /**
  * Delegates for MetricReader.shutdown.
  */
  async shutdown(options) {
    await this._metricReader.shutdown(options);
  }
  selectAggregationTemporality(instrumentType) {
    return this._metricReader.selectAggregationTemporality(instrumentType);
  }
  selectAggregation(instrumentType) {
    return this._metricReader.selectAggregation(instrumentType);
  }
  /**
  * Select the cardinality limit for the given {@link InstrumentType} for this
  * collector.
  */
  selectCardinalityLimit(instrumentType) {
    return this._metricReader.selectCardinalityLimit?.(instrumentType) ?? 2e3;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/view/Predicate.mjs
var ESCAPE = /[\^$\\.+?()[\]{}|]/g;
var PatternPredicate = class PatternPredicate2 {
  _matchAll;
  _regexp;
  constructor(pattern) {
    if (pattern === "*") {
      this._matchAll = true;
      this._regexp = /.*/;
    } else {
      this._matchAll = false;
      this._regexp = new RegExp(PatternPredicate2.escapePattern(pattern));
    }
  }
  match(str) {
    if (this._matchAll) return true;
    return this._regexp.test(str);
  }
  static escapePattern(pattern) {
    return `^${pattern.replace(ESCAPE, "\\$&").replace("*", ".*")}$`;
  }
  static hasWildcard(pattern) {
    return pattern.includes("*");
  }
};
var ExactPredicate = class {
  _matchAll;
  _pattern;
  constructor(pattern) {
    this._matchAll = pattern === void 0;
    this._pattern = pattern;
  }
  match(str) {
    if (this._matchAll) return true;
    if (str === this._pattern) return true;
    return false;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/view/InstrumentSelector.mjs
var InstrumentSelector = class {
  _nameFilter;
  _type;
  _unitFilter;
  constructor(criteria) {
    this._nameFilter = new PatternPredicate(criteria?.name ?? "*");
    this._type = criteria?.type;
    this._unitFilter = new ExactPredicate(criteria?.unit);
  }
  getType() {
    return this._type;
  }
  getNameFilter() {
    return this._nameFilter;
  }
  getUnitFilter() {
    return this._unitFilter;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/view/MeterSelector.mjs
var MeterSelector = class {
  _nameFilter;
  _versionFilter;
  _schemaUrlFilter;
  constructor(criteria) {
    this._nameFilter = new ExactPredicate(criteria?.name);
    this._versionFilter = new ExactPredicate(criteria?.version);
    this._schemaUrlFilter = new ExactPredicate(criteria?.schemaUrl);
  }
  getNameFilter() {
    return this._nameFilter;
  }
  /**
  * TODO: semver filter? no spec yet.
  */
  getVersionFilter() {
    return this._versionFilter;
  }
  getSchemaUrlFilter() {
    return this._schemaUrlFilter;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/view/View.mjs
function isSelectorNotProvided(options) {
  return options.instrumentName == null && options.instrumentType == null && options.instrumentUnit == null && options.meterName == null && options.meterVersion == null && options.meterSchemaUrl == null;
}
function validateViewOptions(viewOptions) {
  if (isSelectorNotProvided(viewOptions)) throw new Error("Cannot create view with no selector arguments supplied");
  if (viewOptions.name != null && (viewOptions?.instrumentName == null || PatternPredicate.hasWildcard(viewOptions.instrumentName))) throw new Error("Views with a specified name must be declared with an instrument selector that selects at most one instrument per meter.");
}
var View = class {
  name;
  description;
  aggregation;
  attributesProcessor;
  instrumentSelector;
  meterSelector;
  aggregationCardinalityLimit;
  /**
  * Create a new {@link View} instance.
  *
  * Parameters can be categorized as two types:
  *  Instrument selection criteria: Used to describe the instrument(s) this view will be applied to.
  *  Will be treated as additive (the Instrument has to meet all the provided criteria to be selected).
  *
  *  Metric stream altering: Alter the metric stream of instruments selected by instrument selection criteria.
  *
  * @param viewOptions {@link ViewOptions} for altering the metric stream and instrument selection.
  * @param viewOptions.name
  * Alters the metric stream:
  *  This will be used as the name of the metrics stream.
  *  If not provided, the original Instrument name will be used.
  * @param viewOptions.description
  * Alters the metric stream:
  *  This will be used as the description of the metrics stream.
  *  If not provided, the original Instrument description will be used by default.
  * @param viewOptions.attributesProcessors
  * Alters the metric stream:
  *  If provided, the attributes will be modified as defined by the added processors.
  *  If not provided, all attribute keys will be used by default.
  * @param viewOptions.aggregationCardinalityLimit
  * Alters the metric stream:
  *  Sets a limit on the number of unique attribute combinations (cardinality) that can be aggregated.
  *  If not provided, the default limit of 2000 will be used.
  * @param viewOptions.aggregation
  * Alters the metric stream:
  *  Alters the {@link Aggregation} of the metric stream.
  * @param viewOptions.instrumentName
  * Instrument selection criteria:
  *  Original name of the Instrument(s) with wildcard support.
  * @param viewOptions.instrumentType
  * Instrument selection criteria:
  *  The original type of the Instrument(s).
  * @param viewOptions.instrumentUnit
  * Instrument selection criteria:
  *  The unit of the Instrument(s).
  * @param viewOptions.meterName
  * Instrument selection criteria:
  *  The name of the Meter. No wildcard support, name must match the meter exactly.
  * @param viewOptions.meterVersion
  * Instrument selection criteria:
  *  The version of the Meter. No wildcard support, version must match exactly.
  * @param viewOptions.meterSchemaUrl
  * Instrument selection criteria:
  *  The schema URL of the Meter. No wildcard support, schema URL must match exactly.
  *
  * @example
  * // Create a view that changes the Instrument 'my.instrument' to use to an
  * // ExplicitBucketHistogramAggregation with the boundaries [20, 30, 40]
  * new View({
  *   aggregation: new ExplicitBucketHistogramAggregation([20, 30, 40]),
  *   instrumentName: 'my.instrument'
  * })
  */
  constructor(viewOptions) {
    validateViewOptions(viewOptions);
    if (viewOptions.attributesProcessors != null) this.attributesProcessor = createMultiAttributesProcessor(viewOptions.attributesProcessors);
    else this.attributesProcessor = createNoopAttributesProcessor();
    this.name = viewOptions.name;
    this.description = viewOptions.description;
    this.aggregation = toAggregation(viewOptions.aggregation ?? { type: 0 });
    this.instrumentSelector = new InstrumentSelector({
      name: viewOptions.instrumentName,
      type: viewOptions.instrumentType,
      unit: viewOptions.instrumentUnit
    });
    this.meterSelector = new MeterSelector({
      name: viewOptions.meterName,
      version: viewOptions.meterVersion,
      schemaUrl: viewOptions.meterSchemaUrl
    });
    this.aggregationCardinalityLimit = viewOptions.aggregationCardinalityLimit;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/utils.mjs
var isPromiseLike = (val) => {
  return val !== null && typeof val === "object" && typeof val.then === "function";
};

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/semconv.mjs
var ATTR_HOST_ARCH = "host.arch";
var ATTR_HOST_ID = "host.id";
var ATTR_HOST_NAME = "host.name";
var ATTR_OS_TYPE = "os.type";
var ATTR_OS_VERSION = "os.version";
var ATTR_PROCESS_COMMAND = "process.command";
var ATTR_PROCESS_COMMAND_ARGS = "process.command_args";
var ATTR_PROCESS_EXECUTABLE_NAME = "process.executable.name";
var ATTR_PROCESS_EXECUTABLE_PATH = "process.executable.path";
var ATTR_PROCESS_OWNER = "process.owner";
var ATTR_PROCESS_PID = "process.pid";
var ATTR_PROCESS_RUNTIME_DESCRIPTION = "process.runtime.description";
var ATTR_PROCESS_RUNTIME_NAME2 = "process.runtime.name";
var ATTR_PROCESS_RUNTIME_VERSION = "process.runtime.version";
var ATTR_SERVICE_INSTANCE_ID2 = "service.instance.id";

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detectors/platform/node/machine-id/getMachineId.mjs
import * as process2 from "process";
var getMachineIdImpl;
async function getMachineId() {
  if (!getMachineIdImpl) switch (process2.platform) {
    case "darwin":
      getMachineIdImpl = (await import("./getMachineId-darwin-TTZNLZC5.mjs")).getMachineId;
      break;
    case "linux":
      getMachineIdImpl = (await import("./getMachineId-linux-A2QP2LR5.mjs")).getMachineId;
      break;
    case "freebsd":
      getMachineIdImpl = (await import("./getMachineId-bsd-7Y2KRTQF.mjs")).getMachineId;
      break;
    case "win32":
      getMachineIdImpl = (await import("./getMachineId-win-NU6HGDSW.mjs")).getMachineId;
      break;
    default:
      getMachineIdImpl = (await import("./getMachineId-unsupported-OLYVCOSU.mjs")).getMachineId;
  }
  return getMachineIdImpl();
}

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detectors/platform/node/utils.mjs
var normalizeArch = (nodeArchString) => {
  switch (nodeArchString) {
    case "arm":
      return "arm32";
    case "ppc":
      return "ppc32";
    case "x64":
      return "amd64";
    default:
      return nodeArchString;
  }
};
var normalizeType = (nodePlatform) => {
  switch (nodePlatform) {
    case "sunos":
      return "solaris";
    case "win32":
      return "windows";
    default:
      return nodePlatform;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detectors/platform/node/HostDetector.mjs
import { arch, hostname } from "os";
var HostDetector = class {
  detect(_config) {
    return { attributes: {
      [ATTR_HOST_NAME]: hostname(),
      [ATTR_HOST_ARCH]: normalizeArch(arch()),
      [ATTR_HOST_ID]: getMachineId()
    } };
  }
};
var hostDetector = new HostDetector();

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detectors/platform/node/OSDetector.mjs
import { platform as platform2, release } from "os";
var OSDetector = class {
  detect(_config) {
    return { attributes: {
      [ATTR_OS_TYPE]: normalizeType(platform2()),
      [ATTR_OS_VERSION]: release()
    } };
  }
};
var osDetector = new OSDetector();

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detectors/platform/node/ProcessDetector.mjs
import * as os from "os";
var ProcessDetector = class {
  detect(_config) {
    const attributes = {
      [ATTR_PROCESS_PID]: process.pid,
      [ATTR_PROCESS_EXECUTABLE_NAME]: process.title,
      [ATTR_PROCESS_EXECUTABLE_PATH]: process.execPath,
      [ATTR_PROCESS_COMMAND_ARGS]: [
        process.argv[0],
        ...process.execArgv,
        ...process.argv.slice(1)
      ],
      [ATTR_PROCESS_RUNTIME_VERSION]: process.versions.node,
      [ATTR_PROCESS_RUNTIME_NAME2]: "nodejs",
      [ATTR_PROCESS_RUNTIME_DESCRIPTION]: "Node.js"
    };
    if (process.argv.length > 1) attributes[ATTR_PROCESS_COMMAND] = process.argv[1];
    try {
      const userInfo2 = os.userInfo();
      attributes[ATTR_PROCESS_OWNER] = userInfo2.username;
    } catch (e) {
      diag.debug(`error obtaining process owner: ${e}`);
    }
    return { attributes };
  }
};
var processDetector = new ProcessDetector();

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detectors/platform/node/ServiceInstanceIdDetector.mjs
import { randomUUID } from "crypto";
var ServiceInstanceIdDetector = class {
  _serviceInstanceId;
  detect(_config) {
    if (!this._serviceInstanceId) this._serviceInstanceId = randomUUID();
    return { attributes: { [ATTR_SERVICE_INSTANCE_ID2]: this._serviceInstanceId } };
  }
};
var serviceInstanceIdDetector = new ServiceInstanceIdDetector();

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detectors/platform/node/default-service-name.mjs
var serviceName;
function defaultServiceName() {
  if (serviceName === void 0) try {
    const argv0 = globalThis.process.argv0;
    serviceName = argv0 ? `unknown_service:${argv0}` : "unknown_service";
  } catch {
    serviceName = "unknown_service";
  }
  return serviceName;
}

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/ResourceImpl.mjs
var ResourceImpl = class ResourceImpl2 {
  _rawAttributes;
  _asyncAttributesPending = false;
  _schemaUrl;
  _memoizedAttributes;
  static FromAttributeList(attributes, options) {
    const res = new ResourceImpl2({}, options);
    res._rawAttributes = guardedRawAttributes(attributes);
    res._asyncAttributesPending = attributes.filter(([_, val]) => isPromiseLike(val)).length > 0;
    return res;
  }
  constructor(resource, options) {
    const attributes = resource.attributes ?? {};
    this._rawAttributes = Object.entries(attributes).map(([k, v]) => {
      if (isPromiseLike(v)) this._asyncAttributesPending = true;
      return [k, v];
    });
    this._rawAttributes = guardedRawAttributes(this._rawAttributes);
    this._schemaUrl = validateSchemaUrl(options?.schemaUrl);
  }
  get asyncAttributesPending() {
    return this._asyncAttributesPending;
  }
  async waitForAsyncAttributes() {
    if (!this.asyncAttributesPending) return;
    for (let i = 0; i < this._rawAttributes.length; i++) {
      const [k, v] = this._rawAttributes[i];
      this._rawAttributes[i] = [k, isPromiseLike(v) ? await v : v];
    }
    this._asyncAttributesPending = false;
  }
  get attributes() {
    if (this.asyncAttributesPending) diag.error("Accessing resource attributes before async attributes settled");
    if (this._memoizedAttributes) return this._memoizedAttributes;
    const attrs = {};
    for (const [k, v] of this._rawAttributes) {
      if (isPromiseLike(v)) {
        diag.debug(`Unsettled resource attribute ${k} skipped`);
        continue;
      }
      if (Object.hasOwn(attrs, k)) {
      } else if (k.length === 0) diag.warn("dropping invalid resource attribute key: <empty string>");
      else if (!isSimpleAttributeValue(v)) diag.warn(`dropping invalid resource attribute value for key "${k}"`);
      else attrs[k] = v;
    }
    if (!this._asyncAttributesPending) this._memoizedAttributes = attrs;
    return attrs;
  }
  getRawAttributes() {
    return this._rawAttributes;
  }
  get schemaUrl() {
    return this._schemaUrl;
  }
  merge(resource) {
    if (resource == null) return this;
    const mergedSchemaUrl = mergeSchemaUrl(this, resource);
    const mergedOptions = mergedSchemaUrl ? { schemaUrl: mergedSchemaUrl } : void 0;
    return ResourceImpl2.FromAttributeList([...resource.getRawAttributes(), ...this.getRawAttributes()], mergedOptions);
  }
};
function resourceFromAttributes(attributes, options) {
  return ResourceImpl.FromAttributeList(Object.entries(attributes), options);
}
function resourceFromDetectedResource(detectedResource, options) {
  return new ResourceImpl(detectedResource, options);
}
function emptyResource() {
  return resourceFromAttributes({});
}
function defaultResource() {
  return resourceFromAttributes({
    [ATTR_SERVICE_NAME]: defaultServiceName(),
    [ATTR_TELEMETRY_SDK_LANGUAGE]: SDK_INFO[ATTR_TELEMETRY_SDK_LANGUAGE],
    [ATTR_TELEMETRY_SDK_NAME]: SDK_INFO[ATTR_TELEMETRY_SDK_NAME],
    [ATTR_TELEMETRY_SDK_VERSION]: SDK_INFO[ATTR_TELEMETRY_SDK_VERSION]
  });
}
function guardedRawAttributes(attributes) {
  return attributes.map(([k, v]) => {
    if (isPromiseLike(v)) return [k, v.then((val) => val, (err) => {
      diag.debug("promise rejection for resource attribute: %s - %s", k, err);
    })];
    return [k, v];
  });
}
function validateSchemaUrl(schemaUrl) {
  if (typeof schemaUrl === "string" || schemaUrl === void 0) return schemaUrl;
  diag.warn("Schema URL must be string or undefined, got %s. Schema URL will be ignored.", schemaUrl);
}
function mergeSchemaUrl(old, updating) {
  const oldSchemaUrl = old?.schemaUrl;
  const updatingSchemaUrl = updating?.schemaUrl;
  const isOldEmpty = oldSchemaUrl === void 0 || oldSchemaUrl === "";
  const isUpdatingEmpty = updatingSchemaUrl === void 0 || updatingSchemaUrl === "";
  if (isOldEmpty) return updatingSchemaUrl;
  if (isUpdatingEmpty) return oldSchemaUrl;
  if (oldSchemaUrl === updatingSchemaUrl) return oldSchemaUrl;
  diag.warn('Schema URL merge conflict: old resource has "%s", updating resource has "%s". Resulting resource will have undefined Schema URL.', oldSchemaUrl, updatingSchemaUrl);
}

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detect-resources.mjs
var detectResources = (config = {}) => {
  return (config.detectors || []).map((d) => {
    try {
      const resource = resourceFromDetectedResource(d.detect(config));
      diag.debug(`${d.constructor.name} found resource.`, resource);
      return resource;
    } catch (e) {
      diag.debug(`${d.constructor.name} failed: ${e.message}`);
      return emptyResource();
    }
  }).reduce((acc, resource) => acc.merge(resource), emptyResource());
};

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detectors/ResourceAttributesEnvDetector.mjs
var ResourceAttributesEnvDetector = class {
  _MAX_LENGTH = 255;
  _COMMA_SEPARATOR = ",";
  _LABEL_KEY_VALUE_SPLITTER = "=";
  detect(_config) {
    const attributes = {};
    const rawAttributes = getStringFromEnv("OTEL_RESOURCE_ATTRIBUTES");
    if (rawAttributes) try {
      const parsedAttributes = this._parseResourceAttributes(rawAttributes);
      Object.assign(attributes, parsedAttributes);
    } catch (e) {
      diag.debug(`ResourceAttributesEnvDetector failed: ${e instanceof Error ? e.message : e}`);
    }
    return { attributes };
  }
  /**
  * Creates an attribute map from the OTEL_RESOURCE_ATTRIBUTES environment
  * variable.
  *
  * OTEL_RESOURCE_ATTRIBUTES: A comma-separated list of attributes in the
  * format "key1=value1,key2=value2". The ',' and '=' characters in keys
  * and values MUST be percent-encoded. Other characters MAY be percent-encoded.
  *
  * Per the spec, on any error (e.g., decoding failure), the entire environment
  * variable value is discarded.
  *
  * @param rawEnvAttributes The resource attributes as a comma-separated list
  * of key/value pairs.
  * @returns The parsed resource attributes.
  * @throws Error if parsing fails (caller handles by discarding all attributes)
  */
  _parseResourceAttributes(rawEnvAttributes) {
    if (!rawEnvAttributes) return {};
    const attributes = {};
    const rawAttributes = rawEnvAttributes.split(this._COMMA_SEPARATOR).filter((attr) => attr.trim() !== "");
    for (const rawAttribute of rawAttributes) {
      const keyValuePair = rawAttribute.split(this._LABEL_KEY_VALUE_SPLITTER);
      if (keyValuePair.length !== 2) throw new Error(`Invalid format for OTEL_RESOURCE_ATTRIBUTES: "${rawAttribute}". Expected format: key=value. The ',' and '=' characters must be percent-encoded in keys and values.`);
      const [rawKey, rawValue] = keyValuePair;
      const key = rawKey.trim();
      const value = rawValue.trim();
      if (key.length === 0) throw new Error(`Invalid OTEL_RESOURCE_ATTRIBUTES: empty attribute key in "${rawAttribute}".`);
      let decodedKey;
      let decodedValue;
      try {
        decodedKey = decodeURIComponent(key);
        decodedValue = decodeURIComponent(value);
      } catch (e) {
        throw new Error(`Failed to percent-decode OTEL_RESOURCE_ATTRIBUTES entry "${rawAttribute}": ${e instanceof Error ? e.message : e}`, { cause: e });
      }
      if (decodedKey.length > this._MAX_LENGTH) throw new Error(`Attribute key exceeds the maximum length of ${this._MAX_LENGTH} characters: "${decodedKey}".`);
      if (decodedValue.length > this._MAX_LENGTH) throw new Error(`Attribute value exceeds the maximum length of ${this._MAX_LENGTH} characters for key "${decodedKey}".`);
      attributes[decodedKey] = decodedValue;
    }
    return attributes;
  }
};
var resourceAttributesEnvDetector = new ResourceAttributesEnvDetector();

// ../../node_modules/.pnpm/@opentelemetry+resources@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/resources/dist/detectors/EnvDetector.mjs
var EnvDetector = class extends ResourceAttributesEnvDetector {
  /**
  * Returns a {@link Resource} populated with attributes from the
  * OTEL_RESOURCE_ATTRIBUTES environment variable. Note this is an async
  * function to conform to the Detector interface.
  *
  * @param config The resource detection config
  */
  detect(_config) {
    const attributes = {};
    const rawAttributes = getStringFromEnv("OTEL_RESOURCE_ATTRIBUTES");
    const serviceName2 = getStringFromEnv("OTEL_SERVICE_NAME");
    if (rawAttributes) try {
      const parsedAttributes = this._parseResourceAttributes(rawAttributes);
      Object.assign(attributes, parsedAttributes);
    } catch (e) {
      diag.debug(`EnvDetector failed: ${e instanceof Error ? e.message : e}`);
    }
    if (serviceName2) attributes[ATTR_SERVICE_NAME] = serviceName2;
    return { attributes };
  }
};
var envDetector = new EnvDetector();

// ../../node_modules/.pnpm/@opentelemetry+sdk-metrics@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-metrics/dist/MeterProvider.mjs
var MeterProvider$1 = class {
  _sharedState;
  _shutdown = false;
  constructor(options) {
    this._sharedState = new MeterProviderSharedState(options?.resource ?? defaultResource());
    if (options?.views != null && options.views.length > 0) for (const viewOption of options.views) this._sharedState.viewRegistry.addView(new View(viewOption));
    if (options?.readers != null && options.readers.length > 0) for (const metricReader of options.readers) {
      const collector = new MetricCollector(this._sharedState, metricReader);
      metricReader.setMetricProducer(collector);
      this._sharedState.metricCollectors.push(collector);
      if (options.sdkMetricsEnabled && metricReader instanceof MetricReader) metricReader._setSelfObsMeterProvider(this);
    }
  }
  /**
  * Get a meter with the configuration of the MeterProvider.
  */
  getMeter(name, version = "", options = {}) {
    if (this._shutdown) {
      diag.warn("A shutdown MeterProvider cannot provide a Meter");
      return createNoopMeter();
    }
    if (typeof name !== "string" || name.length === 0) {
      diag.warn("Invalid MeterProvider instrumentation scope name, using empty string");
      name = "";
    }
    return this._sharedState.getMeterSharedState({
      name,
      version,
      schemaUrl: options.schemaUrl
    }).meter;
  }
  /**
  * Shut down the MeterProvider and all registered
  * MetricReaders.
  *
  * Returns a promise which is resolved when all flushes are complete.
  */
  async shutdown(options) {
    if (this._shutdown) {
      diag.warn("shutdown may only be called once per MeterProvider");
      return;
    }
    this._shutdown = true;
    await Promise.all(this._sharedState.metricCollectors.map((collector) => {
      return collector.shutdown(options);
    }));
  }
  /**
  * Notifies all registered MetricReaders to flush any buffered data.
  *
  * Returns a promise which is resolved when all flushes are complete.
  */
  async forceFlush(options) {
    if (this._shutdown) {
      diag.warn("invalid attempt to force flush after MeterProvider shutdown");
      return;
    }
    await Promise.all(this._sharedState.metricCollectors.map((collector) => {
      return collector.forceFlush(options);
    }));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/metrics/protobuf/metrics-serializer.mjs
function serializeNumberDataPoint(writer, dataPoint, valueType) {
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  writer.writeTag(2, 1);
  writeHrTimeAsFixed64(writer, dataPoint.startTime);
  writer.writeTag(3, 1);
  writeHrTimeAsFixed64(writer, dataPoint.endTime);
  if (valueType === ValueType.INT) {
    writer.writeTag(6, 1);
    writer.writeSfixed64(dataPoint.value);
  } else {
    writer.writeTag(4, 1);
    writer.writeDouble(dataPoint.value);
  }
  if (dataPoint.attributes) writeAttributes(writer, dataPoint.attributes, 7);
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function serializeHistogramDataPoint(writer, dataPoint) {
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  const histogram = dataPoint.value;
  writer.writeTag(2, 1);
  writeHrTimeAsFixed64(writer, dataPoint.startTime);
  writer.writeTag(3, 1);
  writeHrTimeAsFixed64(writer, dataPoint.endTime);
  writer.writeTag(4, 1);
  writer.writeFixed64(histogram.count >>> 0, histogram.count / 4294967296 >>> 0);
  if (histogram.sum !== void 0) {
    writer.writeTag(5, 1);
    writer.writeDouble(histogram.sum);
  }
  if (histogram.buckets.counts.length > 0) {
    writer.writeTag(6, 2);
    const countsStart = writer.startLengthDelimited();
    const countsStartPos = writer.pos;
    for (const count of histogram.buckets.counts) writer.writeFixed64(count >>> 0, count / 4294967296 >>> 0);
    writer.finishLengthDelimited(countsStart, writer.pos - countsStartPos);
  }
  if (histogram.buckets.boundaries.length > 0) {
    writer.writeTag(7, 2);
    const boundsStart = writer.startLengthDelimited();
    const boundsStartPos = writer.pos;
    for (const bound of histogram.buckets.boundaries) writer.writeDouble(bound);
    writer.finishLengthDelimited(boundsStart, writer.pos - boundsStartPos);
  }
  if (dataPoint.attributes) writeAttributes(writer, dataPoint.attributes, 9);
  if (histogram.min !== void 0) {
    writer.writeTag(11, 1);
    writer.writeDouble(histogram.min);
  }
  if (histogram.max !== void 0) {
    writer.writeTag(12, 1);
    writer.writeDouble(histogram.max);
  }
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function serializeExponentialBuckets(writer, offset, bucketCounts) {
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  if (offset !== 0) {
    writer.writeTag(1, 0);
    writer.writeSint32(offset);
  }
  if (bucketCounts.length > 0) {
    writer.writeTag(2, 2);
    const bcStart = writer.startLengthDelimited();
    const bcStartPos = writer.pos;
    for (const count of bucketCounts) writer.writeVarint(count);
    writer.finishLengthDelimited(bcStart, writer.pos - bcStartPos);
  }
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function serializeExponentialHistogramDataPoint(writer, dataPoint) {
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  const histogram = dataPoint.value;
  if (dataPoint.attributes) writeAttributes(writer, dataPoint.attributes, 1);
  writer.writeTag(2, 1);
  writeHrTimeAsFixed64(writer, dataPoint.startTime);
  writer.writeTag(3, 1);
  writeHrTimeAsFixed64(writer, dataPoint.endTime);
  writer.writeTag(4, 1);
  writer.writeFixed64(histogram.count >>> 0, histogram.count / 4294967296 >>> 0);
  if (histogram.sum !== void 0) {
    writer.writeTag(5, 1);
    writer.writeDouble(histogram.sum);
  }
  if (histogram.scale !== 0) {
    writer.writeTag(6, 0);
    writer.writeSint32(histogram.scale);
  }
  writer.writeTag(7, 1);
  writer.writeFixed64(histogram.zeroCount >>> 0, histogram.zeroCount / 4294967296 >>> 0);
  writer.writeTag(8, 2);
  serializeExponentialBuckets(writer, histogram.positive.offset, histogram.positive.bucketCounts);
  writer.writeTag(9, 2);
  serializeExponentialBuckets(writer, histogram.negative.offset, histogram.negative.bucketCounts);
  if (histogram.min !== void 0) {
    writer.writeTag(12, 1);
    writer.writeDouble(histogram.min);
  }
  if (histogram.max !== void 0) {
    writer.writeTag(13, 1);
    writer.writeDouble(histogram.max);
  }
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function serializeMetric(writer, metricData) {
  const metricStart = writer.startLengthDelimited();
  const metricStartPos = writer.pos;
  writer.writeTag(1, 2);
  writer.writeString(metricData.descriptor.name);
  if (metricData.descriptor.description) {
    writer.writeTag(2, 2);
    writer.writeString(metricData.descriptor.description);
  }
  if (metricData.descriptor.unit) {
    writer.writeTag(3, 2);
    writer.writeString(metricData.descriptor.unit);
  }
  switch (metricData.dataPointType) {
    case DataPointType.GAUGE:
      writer.writeTag(5, 2);
      serializeGauge(writer, metricData);
      break;
    case DataPointType.SUM:
      writer.writeTag(7, 2);
      serializeSum(writer, metricData);
      break;
    case DataPointType.HISTOGRAM:
      writer.writeTag(9, 2);
      serializeHistogramMetric(writer, metricData);
      break;
    case DataPointType.EXPONENTIAL_HISTOGRAM:
      writer.writeTag(10, 2);
      serializeExponentialHistogramMetric(writer, metricData);
  }
  writer.finishLengthDelimited(metricStart, writer.pos - metricStartPos);
}
function serializeGauge(writer, metricData) {
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  for (const dataPoint of metricData.dataPoints) {
    writer.writeTag(1, 2);
    serializeNumberDataPoint(writer, dataPoint, metricData.descriptor.valueType);
  }
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function serializeSum(writer, metricData) {
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  for (const dataPoint of metricData.dataPoints) {
    writer.writeTag(1, 2);
    serializeNumberDataPoint(writer, dataPoint, metricData.descriptor.valueType);
  }
  const temporality = toProtoAggregationTemporality(metricData.aggregationTemporality);
  if (temporality !== 0) {
    writer.writeTag(2, 0);
    writer.writeVarint(temporality);
  }
  if (metricData.isMonotonic) {
    writer.writeTag(3, 0);
    writer.writeVarint(1);
  }
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function serializeHistogramMetric(writer, metricData) {
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  for (const dataPoint of metricData.dataPoints) {
    writer.writeTag(1, 2);
    serializeHistogramDataPoint(writer, dataPoint);
  }
  const temporality = toProtoAggregationTemporality(metricData.aggregationTemporality);
  if (temporality !== 0) {
    writer.writeTag(2, 0);
    writer.writeVarint(temporality);
  }
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function serializeExponentialHistogramMetric(writer, metricData) {
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  for (const dataPoint of metricData.dataPoints) {
    writer.writeTag(1, 2);
    serializeExponentialHistogramDataPoint(writer, dataPoint);
  }
  const temporality = toProtoAggregationTemporality(metricData.aggregationTemporality);
  if (temporality !== 0) {
    writer.writeTag(2, 0);
    writer.writeVarint(temporality);
  }
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function serializeScopeMetrics(writer, scopeMetrics) {
  const scopeStart = writer.startLengthDelimited();
  const scopeStartPos = writer.pos;
  writeInstrumentationScope(writer, scopeMetrics.scope, 1);
  for (const metric of scopeMetrics.metrics) {
    writer.writeTag(2, 2);
    serializeMetric(writer, metric);
  }
  if (scopeMetrics.scope.schemaUrl) {
    writer.writeTag(3, 2);
    writer.writeString(scopeMetrics.scope.schemaUrl);
  }
  writer.finishLengthDelimited(scopeStart, writer.pos - scopeStartPos);
}
function serializeResourceMetrics(writer, resourceMetrics) {
  const start = writer.startLengthDelimited();
  const startPos = writer.pos;
  writeResource(writer, resourceMetrics.resource, 1);
  for (const scopeMetrics of resourceMetrics.scopeMetrics) {
    writer.writeTag(2, 2);
    serializeScopeMetrics(writer, scopeMetrics);
  }
  if (resourceMetrics.resource.schemaUrl) {
    writer.writeTag(3, 2);
    writer.writeString(resourceMetrics.resource.schemaUrl);
  }
  writer.finishLengthDelimited(start, writer.pos - startPos);
}
function toProtoAggregationTemporality(temporality) {
  switch (temporality) {
    case AggregationTemporality.DELTA:
      return 1;
    case AggregationTemporality.CUMULATIVE:
      return 2;
    default:
      return 0;
  }
}
function serializeMetricsExportRequest(resourceMetrics) {
  const estimator = new ProtobufSizeEstimator();
  estimator.writeTag(1, 2);
  serializeResourceMetrics(estimator, resourceMetrics);
  const writer = new ProtobufWriter(estimator.pos);
  writer.writeTag(1, 2);
  serializeResourceMetrics(writer, resourceMetrics);
  return writer.finish();
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/metrics/protobuf/response-deserializer.mjs
function deserializePartialSuccess2(data) {
  const reader = new ProtobufReader(data);
  const result = {};
  while (!reader.isAtEnd()) {
    const { fieldNumber, wireType } = reader.readTag();
    switch (fieldNumber) {
      case 1:
        if (wireType === 0) result.rejectedDataPoints = reader.readVarint();
        else reader.skip(wireType);
        break;
      case 2:
        if (wireType === 2) result.errorMessage = reader.readString();
        else reader.skip(wireType);
        break;
      default:
        reader.skip(wireType);
    }
  }
  return result;
}
function deserializeExportMetricsServiceResponse(data) {
  const reader = new ProtobufReader(data);
  const result = {};
  while (!reader.isAtEnd()) {
    const { fieldNumber, wireType } = reader.readTag();
    switch (fieldNumber) {
      case 1:
        if (wireType === 2) result.partialSuccess = deserializePartialSuccess2(reader.readBytes());
        else reader.skip(wireType);
        break;
      default:
        reader.skip(wireType);
    }
  }
  return result;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/metrics/protobuf/metrics.mjs
var ProtobufMetricsSerializer = {
  serializeRequest: (arg) => {
    return serializeMetricsExportRequest(arg);
  },
  deserializeResponse: (arg) => {
    return deserializeExportMetricsServiceResponse(arg);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/trace/protobuf/trace-serializer.mjs
var SPAN_FLAGS_CONTEXT_HAS_IS_REMOTE_MASK = 256;
var SPAN_FLAGS_CONTEXT_IS_REMOTE_MASK = 512;
function buildSpanFlags(traceFlags, isRemote) {
  let flags = traceFlags & 255 | SPAN_FLAGS_CONTEXT_HAS_IS_REMOTE_MASK;
  if (isRemote) flags |= SPAN_FLAGS_CONTEXT_IS_REMOTE_MASK;
  return flags;
}
function serializeStatus(writer, status) {
  const statusStart = writer.startLengthDelimited();
  const statusStartPos = writer.pos;
  if (status.message) {
    writer.writeTag(2, 2);
    writer.writeString(status.message);
  }
  writer.writeTag(3, 0);
  writer.writeVarint(status.code);
  writer.finishLengthDelimited(statusStart, writer.pos - statusStartPos);
}
function serializeEvent(writer, event) {
  const eventStart = writer.startLengthDelimited();
  const eventStartPos = writer.pos;
  writer.writeTag(1, 1);
  writeHrTimeAsFixed64(writer, event.time);
  writer.writeTag(2, 2);
  writer.writeString(event.name);
  if (event.attributes) writeAttributes(writer, event.attributes, 3);
  writer.writeTag(4, 0);
  writer.writeVarint(event.droppedAttributesCount || 0);
  writer.finishLengthDelimited(eventStart, writer.pos - eventStartPos);
}
function serializeLink(writer, link) {
  const linkStart = writer.startLengthDelimited();
  const linkStartPos = writer.pos;
  const context2 = link.context;
  writer.writeTag(1, 2);
  writer.writeBytes(hexToBinary(context2.traceId));
  writer.writeTag(2, 2);
  writer.writeBytes(hexToBinary(context2.spanId));
  const linkTraceState = context2.traceState?.serialize();
  if (linkTraceState) {
    writer.writeTag(3, 2);
    writer.writeString(linkTraceState);
  }
  if (link.attributes) writeAttributes(writer, link.attributes, 4);
  writer.writeTag(5, 0);
  writer.writeVarint(link.droppedAttributesCount || 0);
  const linkFlags = buildSpanFlags(context2.traceFlags, context2.isRemote);
  if (linkFlags) {
    writer.writeTag(6, 5);
    writer.writeFixed32(linkFlags);
  }
  writer.finishLengthDelimited(linkStart, writer.pos - linkStartPos);
}
function serializeSpan(writer, span) {
  const spanStart = writer.startLengthDelimited();
  const spanStartPos = writer.pos;
  const ctx = span.spanContext();
  writer.writeTag(1, 2);
  writer.writeBytes(hexToBinary(ctx.traceId));
  writer.writeTag(2, 2);
  writer.writeBytes(hexToBinary(ctx.spanId));
  const traceState = ctx.traceState?.serialize();
  if (traceState) {
    writer.writeTag(3, 2);
    writer.writeString(traceState);
  }
  if (span.parentSpanContext?.spanId) {
    writer.writeTag(4, 2);
    writer.writeBytes(hexToBinary(span.parentSpanContext.spanId));
  }
  writer.writeTag(5, 2);
  writer.writeString(span.name);
  const kind = span.kind == null ? 0 : span.kind + 1;
  if (kind !== 0) {
    writer.writeTag(6, 0);
    writer.writeVarint(kind);
  }
  writer.writeTag(7, 1);
  writeHrTimeAsFixed64(writer, span.startTime);
  writer.writeTag(8, 1);
  writeHrTimeAsFixed64(writer, span.endTime);
  if (span.attributes) writeAttributes(writer, span.attributes, 9);
  writer.writeTag(10, 0);
  writer.writeVarint(span.droppedAttributesCount);
  for (const event of span.events) {
    writer.writeTag(11, 2);
    serializeEvent(writer, event);
  }
  writer.writeTag(12, 0);
  writer.writeVarint(span.droppedEventsCount);
  for (const link of span.links) {
    writer.writeTag(13, 2);
    serializeLink(writer, link);
  }
  writer.writeTag(14, 0);
  writer.writeVarint(span.droppedLinksCount);
  writer.writeTag(15, 2);
  serializeStatus(writer, span.status);
  const flags = buildSpanFlags(ctx.traceFlags, span.parentSpanContext?.isRemote);
  if (flags) {
    writer.writeTag(16, 5);
    writer.writeFixed32(flags);
  }
  writer.finishLengthDelimited(spanStart, writer.pos - spanStartPos);
}
function serializeScopeSpans(writer, scope, spans) {
  const scopeSpansStart = writer.startLengthDelimited();
  const scopeSpansStartPos = writer.pos;
  writeInstrumentationScope(writer, scope, 1);
  for (const span of spans) {
    writer.writeTag(2, 2);
    serializeSpan(writer, span);
  }
  if (scope.schemaUrl) {
    writer.writeTag(3, 2);
    writer.writeString(scope.schemaUrl);
  }
  writer.finishLengthDelimited(scopeSpansStart, writer.pos - scopeSpansStartPos);
}
function serializeResourceSpans(writer, resource, scopeMap) {
  const resourceSpansStart = writer.startLengthDelimited();
  const resourceSpansStartPos = writer.pos;
  writeResource(writer, resource, 1);
  for (const scopeSpans of scopeMap.values()) {
    writer.writeTag(2, 2);
    const scope = scopeSpans[0].instrumentationScope;
    serializeScopeSpans(writer, scope, scopeSpans);
  }
  if (resource.schemaUrl) {
    writer.writeTag(3, 2);
    writer.writeString(resource.schemaUrl);
  }
  writer.finishLengthDelimited(resourceSpansStart, writer.pos - resourceSpansStartPos);
}
function createResourceMap2(spans) {
  const resourceMap = /* @__PURE__ */ new Map();
  for (const span of spans) {
    const resource = span.resource;
    const scope = span.instrumentationScope;
    let scopeMap = resourceMap.get(resource);
    if (!scopeMap) {
      scopeMap = /* @__PURE__ */ new Map();
      resourceMap.set(resource, scopeMap);
    }
    let records = scopeMap.get(scope);
    if (!records) {
      records = [];
      scopeMap.set(scope, records);
    }
    records.push(span);
  }
  return resourceMap;
}
function serializeTraceExportRequest(spans) {
  const resourceMap = createResourceMap2(spans);
  const estimator = new ProtobufSizeEstimator();
  for (const [resource, scopeMap] of resourceMap) {
    estimator.writeTag(1, 2);
    serializeResourceSpans(estimator, resource, scopeMap);
  }
  const writer = new ProtobufWriter(estimator.pos);
  for (const [resource, scopeMap] of resourceMap) {
    writer.writeTag(1, 2);
    serializeResourceSpans(writer, resource, scopeMap);
  }
  return writer.finish();
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/trace/protobuf/response-deserializer.mjs
function deserializePartialSuccess3(data) {
  const reader = new ProtobufReader(data);
  const result = {};
  while (!reader.isAtEnd()) {
    const { fieldNumber, wireType } = reader.readTag();
    switch (fieldNumber) {
      case 1:
        if (wireType === 0) result.rejectedSpans = reader.readVarint();
        else reader.skip(wireType);
        break;
      case 2:
        if (wireType === 2) result.errorMessage = reader.readString();
        else reader.skip(wireType);
        break;
      default:
        reader.skip(wireType);
    }
  }
  return result;
}
function deserializeExportTraceServiceResponse(data) {
  const reader = new ProtobufReader(data);
  const result = {};
  while (!reader.isAtEnd()) {
    const { fieldNumber, wireType } = reader.readTag();
    switch (fieldNumber) {
      case 1:
        if (wireType === 2) result.partialSuccess = deserializePartialSuccess3(reader.readBytes());
        else reader.skip(wireType);
        break;
      default:
        reader.skip(wireType);
    }
  }
  return result;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/trace/protobuf/trace.mjs
var ProtobufTraceSerializer = {
  serializeRequest: (arg) => {
    return serializeTraceExportRequest(arg);
  },
  deserializeResponse: (arg) => {
    return deserializeExportTraceServiceResponse(arg);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/common/internal.mjs
function createResource(resource, encoder) {
  const result = {
    attributes: toAttributes(resource.attributes, encoder),
    droppedAttributesCount: 0
  };
  const schemaUrl = resource.schemaUrl;
  if (schemaUrl && schemaUrl !== "") result.schemaUrl = schemaUrl;
  return result;
}
function createInstrumentationScope(scope, encoder) {
  const result = {
    name: scope.name,
    version: scope.version
  };
  if (scope.attributes && Object.keys(scope.attributes).length > 0) {
    result.attributes = toAttributes(scope.attributes, encoder);
    result.droppedAttributesCount = scope.droppedAttributesCount ?? 0;
  }
  return result;
}
function toAttributes(attributes, encoder) {
  return Object.keys(attributes).map((key) => toKeyValue(key, attributes[key], encoder));
}
function toKeyValue(key, value, encoder) {
  return {
    key,
    value: toAnyValue(value, encoder)
  };
}
function toAnyValue(value, encoder) {
  const t = typeof value;
  if (t === "string") return { stringValue: value };
  if (t === "number") {
    if (!Number.isInteger(value)) return { doubleValue: value };
    return { intValue: value };
  }
  if (t === "boolean") return { boolValue: value };
  if (value instanceof Uint8Array) return { bytesValue: encoder.encodeUint8Array(value) };
  if (Array.isArray(value)) {
    const values = new Array(value.length);
    for (let i = 0; i < value.length; i++) values[i] = toAnyValue(value[i], encoder);
    return { arrayValue: { values } };
  }
  if (t === "object" && value != null) {
    const keys = Object.keys(value);
    const values = new Array(keys.length);
    for (let i = 0; i < keys.length; i++) values[i] = {
      key: keys[i],
      value: toAnyValue(value[keys[i]], encoder)
    };
    return { kvlistValue: { values } };
  }
  return {};
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/logs/internal.mjs
function createExportLogsServiceRequest(logRecords, encoder) {
  return { resourceLogs: logRecordsToResourceLogs(logRecords, encoder) };
}
function createResourceMap3(logRecords) {
  const resourceMap = /* @__PURE__ */ new Map();
  for (const record of logRecords) {
    const { resource, instrumentationScope } = record;
    let ismMap = resourceMap.get(resource);
    if (!ismMap) {
      ismMap = /* @__PURE__ */ new Map();
      resourceMap.set(resource, ismMap);
    }
    let records = ismMap.get(instrumentationScope);
    if (!records) {
      records = [];
      ismMap.set(instrumentationScope, records);
    }
    records.push(record);
  }
  return resourceMap;
}
function logRecordsToResourceLogs(logRecords, encoder) {
  const resourceMap = createResourceMap3(logRecords);
  return Array.from(resourceMap, ([resource, ismMap]) => {
    const processedResource = createResource(resource, encoder);
    return {
      resource: processedResource,
      scopeLogs: Array.from(ismMap, ([, scopeLogs]) => {
        return {
          scope: createInstrumentationScope(scopeLogs[0].instrumentationScope, encoder),
          logRecords: scopeLogs.map((log) => toLogRecord(log, encoder)),
          schemaUrl: scopeLogs[0].instrumentationScope.schemaUrl
        };
      }),
      schemaUrl: processedResource.schemaUrl
    };
  });
}
function toLogRecord(log, encoder) {
  return {
    timeUnixNano: encoder.encodeHrTime(log.hrTime),
    observedTimeUnixNano: encoder.encodeHrTime(log.hrTimeObserved),
    severityNumber: toSeverityNumber(log.severityNumber),
    severityText: log.severityText,
    body: toAnyValue(log.body, encoder),
    eventName: log.eventName,
    attributes: toAttributes(log.attributes, encoder),
    droppedAttributesCount: log.droppedAttributesCount,
    flags: log.spanContext?.traceFlags,
    traceId: encoder.encodeOptionalSpanContext(log.spanContext?.traceId),
    spanId: encoder.encodeOptionalSpanContext(log.spanContext?.spanId)
  };
}
function toSeverityNumber(severityNumber) {
  return severityNumber;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/common/utils.mjs
function hrTimeToNanos(hrTime2) {
  const NANOSECONDS = BigInt(1e9);
  return BigInt(Math.trunc(hrTime2[0])) * NANOSECONDS + BigInt(Math.trunc(hrTime2[1]));
}
function encodeAsString(hrTime2) {
  return hrTimeToNanos(hrTime2).toString();
}
var encodeTimestamp = typeof BigInt !== "undefined" ? encodeAsString : hrTimeToNanoseconds;
function identity(value) {
  return value;
}
var JSON_ENCODER = {
  encodeHrTime: encodeTimestamp,
  encodeSpanContext: identity,
  encodeOptionalSpanContext: identity,
  encodeUint8Array: encodeBase64
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/logs/json/logs.mjs
var JsonLogsSerializer = {
  serializeRequest: (arg) => {
    const request = createExportLogsServiceRequest(arg, JSON_ENCODER);
    return new TextEncoder().encode(JSON.stringify(request));
  },
  deserializeResponse: (arg) => {
    if (arg.length === 0) return {};
    const decoder = new TextDecoder();
    try {
      return JSON.parse(decoder.decode(arg));
    } catch (err) {
      diag.warn(`Failed to parse logs export response: ${err.message}. Returning empty response`);
      return {};
    }
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/metrics/internal.mjs
function toResourceMetrics(resourceMetrics, encoder) {
  const processedResource = createResource(resourceMetrics.resource, encoder);
  return {
    resource: processedResource,
    schemaUrl: processedResource.schemaUrl,
    scopeMetrics: toScopeMetrics(resourceMetrics.scopeMetrics, encoder)
  };
}
function toScopeMetrics(scopeMetrics, encoder) {
  return Array.from(scopeMetrics.map((metrics2) => ({
    scope: createInstrumentationScope(metrics2.scope, encoder),
    metrics: metrics2.metrics.map((metricData) => toMetric(metricData, encoder)),
    schemaUrl: metrics2.scope.schemaUrl
  })));
}
function toMetric(metricData, encoder) {
  const out = {
    name: metricData.descriptor.name,
    description: metricData.descriptor.description,
    unit: metricData.descriptor.unit
  };
  const aggregationTemporality = toAggregationTemporality(metricData.aggregationTemporality);
  switch (metricData.dataPointType) {
    case DataPointType.SUM:
      out.sum = {
        aggregationTemporality,
        isMonotonic: metricData.isMonotonic,
        dataPoints: toSingularDataPoints(metricData, encoder)
      };
      break;
    case DataPointType.GAUGE:
      out.gauge = { dataPoints: toSingularDataPoints(metricData, encoder) };
      break;
    case DataPointType.HISTOGRAM:
      out.histogram = {
        aggregationTemporality,
        dataPoints: toHistogramDataPoints(metricData, encoder)
      };
      break;
    case DataPointType.EXPONENTIAL_HISTOGRAM:
      out.exponentialHistogram = {
        aggregationTemporality,
        dataPoints: toExponentialHistogramDataPoints(metricData, encoder)
      };
  }
  return out;
}
function toSingularDataPoint(dataPoint, valueType, encoder) {
  const out = {
    attributes: toAttributes(dataPoint.attributes, encoder),
    startTimeUnixNano: encoder.encodeHrTime(dataPoint.startTime),
    timeUnixNano: encoder.encodeHrTime(dataPoint.endTime)
  };
  switch (valueType) {
    case ValueType.INT:
      out.asInt = dataPoint.value;
      break;
    case ValueType.DOUBLE:
      out.asDouble = dataPoint.value;
  }
  return out;
}
function toSingularDataPoints(metricData, encoder) {
  return metricData.dataPoints.map((dataPoint) => {
    return toSingularDataPoint(dataPoint, metricData.descriptor.valueType, encoder);
  });
}
function toHistogramDataPoints(metricData, encoder) {
  return metricData.dataPoints.map((dataPoint) => {
    const histogram = dataPoint.value;
    return {
      attributes: toAttributes(dataPoint.attributes, encoder),
      bucketCounts: histogram.buckets.counts,
      explicitBounds: histogram.buckets.boundaries,
      count: histogram.count,
      sum: histogram.sum,
      min: histogram.min,
      max: histogram.max,
      startTimeUnixNano: encoder.encodeHrTime(dataPoint.startTime),
      timeUnixNano: encoder.encodeHrTime(dataPoint.endTime)
    };
  });
}
function toExponentialHistogramDataPoints(metricData, encoder) {
  return metricData.dataPoints.map((dataPoint) => {
    const histogram = dataPoint.value;
    return {
      attributes: toAttributes(dataPoint.attributes, encoder),
      count: histogram.count,
      min: histogram.min,
      max: histogram.max,
      sum: histogram.sum,
      positive: {
        offset: histogram.positive.offset,
        bucketCounts: histogram.positive.bucketCounts
      },
      negative: {
        offset: histogram.negative.offset,
        bucketCounts: histogram.negative.bucketCounts
      },
      scale: histogram.scale,
      zeroCount: histogram.zeroCount,
      startTimeUnixNano: encoder.encodeHrTime(dataPoint.startTime),
      timeUnixNano: encoder.encodeHrTime(dataPoint.endTime)
    };
  });
}
function toAggregationTemporality(temporality) {
  switch (temporality) {
    case AggregationTemporality.DELTA:
      return 1;
    case AggregationTemporality.CUMULATIVE:
      return 2;
  }
}
function createExportMetricsServiceRequest(resourceMetrics, encoder) {
  return { resourceMetrics: resourceMetrics.map((metrics2) => toResourceMetrics(metrics2, encoder)) };
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/metrics/json/metrics.mjs
var JsonMetricsSerializer = {
  serializeRequest: (arg) => {
    const request = createExportMetricsServiceRequest([arg], JSON_ENCODER);
    return new TextEncoder().encode(JSON.stringify(request));
  },
  deserializeResponse: (arg) => {
    if (arg.length === 0) return {};
    const decoder = new TextDecoder();
    try {
      return JSON.parse(decoder.decode(arg));
    } catch (err) {
      diag.warn(`Failed to parse metrics export response: ${err.message}. Returning empty response`);
      return {};
    }
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/trace/internal.mjs
var SPAN_FLAGS_CONTEXT_HAS_IS_REMOTE_MASK2 = 256;
var SPAN_FLAGS_CONTEXT_IS_REMOTE_MASK2 = 512;
function buildSpanFlagsFrom(traceFlags, isRemote) {
  let flags = traceFlags & 255 | SPAN_FLAGS_CONTEXT_HAS_IS_REMOTE_MASK2;
  if (isRemote) flags |= SPAN_FLAGS_CONTEXT_IS_REMOTE_MASK2;
  return flags;
}
function sdkSpanToOtlpSpan(span, encoder) {
  const ctx = span.spanContext();
  const status = span.status;
  const parentSpanId = span.parentSpanContext?.spanId ? encoder.encodeSpanContext(span.parentSpanContext?.spanId) : void 0;
  return {
    traceId: encoder.encodeSpanContext(ctx.traceId),
    spanId: encoder.encodeSpanContext(ctx.spanId),
    parentSpanId,
    traceState: ctx.traceState?.serialize(),
    name: span.name,
    kind: span.kind == null ? 0 : span.kind + 1,
    startTimeUnixNano: encoder.encodeHrTime(span.startTime),
    endTimeUnixNano: encoder.encodeHrTime(span.endTime),
    attributes: toAttributes(span.attributes, encoder),
    droppedAttributesCount: span.droppedAttributesCount,
    events: span.events.map((event) => toOtlpSpanEvent(event, encoder)),
    droppedEventsCount: span.droppedEventsCount,
    status: {
      code: status.code,
      message: status.message
    },
    links: span.links.map((link) => toOtlpLink(link, encoder)),
    droppedLinksCount: span.droppedLinksCount,
    flags: buildSpanFlagsFrom(ctx.traceFlags, span.parentSpanContext?.isRemote)
  };
}
function toOtlpLink(link, encoder) {
  return {
    attributes: link.attributes ? toAttributes(link.attributes, encoder) : [],
    spanId: encoder.encodeSpanContext(link.context.spanId),
    traceId: encoder.encodeSpanContext(link.context.traceId),
    traceState: link.context.traceState?.serialize(),
    droppedAttributesCount: link.droppedAttributesCount || 0,
    flags: buildSpanFlagsFrom(link.context.traceFlags, link.context.isRemote)
  };
}
function toOtlpSpanEvent(timedEvent, encoder) {
  return {
    attributes: timedEvent.attributes ? toAttributes(timedEvent.attributes, encoder) : [],
    name: timedEvent.name,
    timeUnixNano: encoder.encodeHrTime(timedEvent.time),
    droppedAttributesCount: timedEvent.droppedAttributesCount || 0
  };
}
function createExportTraceServiceRequest(spans, encoder) {
  return { resourceSpans: spanRecordsToResourceSpans(spans, encoder) };
}
function createResourceMap4(readableSpans) {
  const resourceMap = /* @__PURE__ */ new Map();
  for (const record of readableSpans) {
    let ilsMap = resourceMap.get(record.resource);
    if (!ilsMap) {
      ilsMap = /* @__PURE__ */ new Map();
      resourceMap.set(record.resource, ilsMap);
    }
    const instrumentationScopeKey = `${record.instrumentationScope.name}@${record.instrumentationScope.version || ""}:${record.instrumentationScope.schemaUrl || ""}`;
    let records = ilsMap.get(instrumentationScopeKey);
    if (!records) {
      records = [];
      ilsMap.set(instrumentationScopeKey, records);
    }
    records.push(record);
  }
  return resourceMap;
}
function spanRecordsToResourceSpans(readableSpans, encoder) {
  const resourceMap = createResourceMap4(readableSpans);
  const out = [];
  const entryIterator = resourceMap.entries();
  let entry = entryIterator.next();
  while (!entry.done) {
    const [resource, ilmMap] = entry.value;
    const scopeResourceSpans = [];
    const ilmIterator = ilmMap.values();
    let ilmEntry = ilmIterator.next();
    while (!ilmEntry.done) {
      const scopeSpans = ilmEntry.value;
      if (scopeSpans.length > 0) {
        const spans = scopeSpans.map((readableSpan) => sdkSpanToOtlpSpan(readableSpan, encoder));
        scopeResourceSpans.push({
          scope: createInstrumentationScope(scopeSpans[0].instrumentationScope, encoder),
          spans,
          schemaUrl: scopeSpans[0].instrumentationScope.schemaUrl
        });
      }
      ilmEntry = ilmIterator.next();
    }
    const processedResource = createResource(resource, encoder);
    const transformedSpans = {
      resource: processedResource,
      scopeSpans: scopeResourceSpans,
      schemaUrl: processedResource.schemaUrl
    };
    out.push(transformedSpans);
    entry = entryIterator.next();
  }
  return out;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-transformer@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-transformer/dist/trace/json/trace.mjs
var JsonTraceSerializer = {
  serializeRequest: (arg) => {
    const request = createExportTraceServiceRequest(arg, JSON_ENCODER);
    return new TextEncoder().encode(JSON.stringify(request));
  },
  deserializeResponse: (arg) => {
    if (arg.length === 0) return {};
    const decoder = new TextDecoder();
    try {
      return JSON.parse(decoder.decode(arg));
    } catch (err) {
      diag.warn(`Failed to parse trace export response: ${err.message}. Returning empty response`);
      return {};
    }
  }
};

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/util.mjs
function validateAndNormalizeHeaders(partialHeaders) {
  const headers = {};
  Object.entries(partialHeaders ?? {}).forEach(([key, value]) => {
    if (typeof value !== "undefined") headers[key] = String(value);
    else diag.warn(`Header "${key}" has invalid value (${value}) and will be ignored`);
  });
  return headers;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/configuration/otlp-http-configuration.mjs
function mergeHeaders(userProvidedHeaders, fallbackHeaders, defaultHeaders) {
  return async () => {
    const requiredHeaders = { ...await defaultHeaders() };
    const headers = {};
    if (fallbackHeaders != null) Object.assign(headers, await fallbackHeaders());
    if (userProvidedHeaders != null) Object.assign(headers, validateAndNormalizeHeaders(await userProvidedHeaders()));
    return Object.assign(headers, requiredHeaders);
  };
}
function validateUserProvidedUrl(url) {
  if (url == null) return;
  try {
    const base = globalThis.location?.href;
    return new URL(url, base).href;
  } catch {
    throw new Error(`Configuration: Could not parse user-provided export URL: '${url}'`);
  }
}
function mergeOtlpHttpConfigurationWithDefaults(userProvidedConfiguration, fallbackConfiguration, defaultConfiguration) {
  return {
    ...mergeOtlpSharedConfigurationWithDefaults(userProvidedConfiguration, fallbackConfiguration, defaultConfiguration),
    headers: mergeHeaders(userProvidedConfiguration.headers, fallbackConfiguration.headers, defaultConfiguration.headers),
    url: validateUserProvidedUrl(userProvidedConfiguration.url) ?? fallbackConfiguration.url ?? defaultConfiguration.url
  };
}
function getHttpConfigurationDefaults(requiredHeaders, signalResourcePath) {
  return {
    ...getSharedConfigurationDefaults(),
    headers: async () => requiredHeaders,
    url: "http://localhost:4318/" + signalResourcePath
  };
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/platform/node/configuration/otlp-node-http-configuration.mjs
function httpAgentFactoryFromOptions(options) {
  return async (protocol) => {
    const isInsecure = protocol === "http:";
    const { Agent } = await (isInsecure ? import("http") : import("https"));
    if (isInsecure) {
      const { ca, cert, key, ...insecureOptions } = options;
      return new Agent(insecureOptions);
    }
    return new Agent(options);
  };
}
function mergeOtlpNodeHttpConfigurationWithDefaults(userProvidedConfiguration, fallbackConfiguration, defaultConfiguration) {
  return {
    ...mergeOtlpHttpConfigurationWithDefaults(userProvidedConfiguration, fallbackConfiguration, defaultConfiguration),
    agentFactory: userProvidedConfiguration.agentFactory ?? fallbackConfiguration.agentFactory ?? defaultConfiguration.agentFactory,
    userAgent: userProvidedConfiguration.userAgent
  };
}
function getNodeHttpConfigurationDefaults(requiredHeaders, signalResourcePath) {
  return {
    ...getHttpConfigurationDefaults(requiredHeaders, signalResourcePath),
    agentFactory: httpAgentFactoryFromOptions({ keepAlive: true })
  };
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/is-export-retryable.mjs
function isExportHTTPErrorRetryable(statusCode) {
  return statusCode === 429 || statusCode === 502 || statusCode === 503 || statusCode === 504;
}
function parseRetryAfterToMills(retryAfter) {
  if (retryAfter == null) return;
  const seconds = Number.parseInt(retryAfter, 10);
  if (Number.isInteger(seconds)) return seconds > 0 ? seconds * 1e3 : -1;
  const delay = new Date(retryAfter).getTime() - Date.now();
  if (delay >= 0) return delay;
  return 0;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/platform/node/transport/http-transport-utils.mjs
import * as zlib from "zlib";
import { Readable } from "stream";
var DEFAULT_USER_AGENT = `OTel-OTLP-Exporter-JavaScript/${VERSION3}`;
var MAX_RESPONSE_BODY_SIZE = 4194304;
function sendWithHttp(request, url, headers, compression, userAgent, agent, data, timeoutMillis) {
  return new Promise((resolve3) => {
    const parsedUrl = new URL(url);
    if (userAgent) headers["User-Agent"] = `${userAgent} ${DEFAULT_USER_AGENT}`;
    else headers["User-Agent"] = DEFAULT_USER_AGENT;
    const req = request(parsedUrl, {
      method: "POST",
      headers,
      agent
    }, (res) => {
      const responseData = [];
      let responseSize = 0;
      res.on("data", (chunk) => {
        responseSize += chunk.length;
        if (responseSize > 4194304) {
          resolve3({
            status: "failure",
            error: /* @__PURE__ */ new Error(`OTLP export response body exceeded size limit of ${MAX_RESPONSE_BODY_SIZE} bytes`)
          });
          res.destroy();
          return;
        }
        responseData.push(chunk);
      });
      res.on("end", () => {
        if (res.statusCode && res.statusCode <= 299) resolve3({
          status: "success",
          data: Buffer.concat(responseData)
        });
        else if (res.statusCode && isExportHTTPErrorRetryable(res.statusCode)) resolve3({
          status: "retryable",
          retryInMillis: parseRetryAfterToMills(res.headers["retry-after"])
        });
        else resolve3({
          status: "failure",
          error: new OTLPExporterError(res.statusMessage, res.statusCode, Buffer.concat(responseData).toString())
        });
      });
      res.on("error", (error) => {
        if (res.statusCode && res.statusCode <= 299) resolve3({ status: "success" });
        else if (res.statusCode && isExportHTTPErrorRetryable(res.statusCode)) resolve3({
          status: "retryable",
          error,
          retryInMillis: parseRetryAfterToMills(res.headers["retry-after"])
        });
        else resolve3({
          status: "failure",
          error
        });
      });
    });
    req.setTimeout(timeoutMillis, () => {
      req.destroy();
      resolve3({
        status: "retryable",
        error: /* @__PURE__ */ new Error("Request timed out")
      });
    });
    req.on("error", (error) => {
      if (isHttpTransportNetworkErrorRetryable(error)) resolve3({
        status: "retryable",
        error
      });
      else resolve3({
        status: "failure",
        error
      });
    });
    compressAndSend(req, compression, data, (error) => {
      resolve3({
        status: "failure",
        error
      });
    });
  });
}
function compressAndSend(req, compression, data, onError) {
  let dataStream = readableFromUint8Array(data);
  if (compression === "gzip") {
    req.setHeader("Content-Encoding", "gzip");
    dataStream = dataStream.on("error", onError).pipe(zlib.createGzip()).on("error", onError);
  }
  dataStream.pipe(req).on("error", onError);
}
function readableFromUint8Array(buff) {
  const readable = new Readable();
  readable.push(buff);
  readable.push(null);
  return readable;
}
function isHttpTransportNetworkErrorRetryable(error) {
  const RETRYABLE_NETWORK_ERROR_CODES = /* @__PURE__ */ new Set([
    "ECONNRESET",
    "ECONNREFUSED",
    "EPIPE",
    "ETIMEDOUT",
    "EAI_AGAIN",
    "ENOTFOUND",
    "ENETUNREACH",
    "EHOSTUNREACH"
  ]);
  if ("code" in error && typeof error.code === "string") return RETRYABLE_NETWORK_ERROR_CODES.has(error.code);
  return false;
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/platform/node/transport/http-exporter-transport.mjs
var HttpExporterTransport = class {
  _utils = null;
  _parameters;
  constructor(parameters) {
    this._parameters = parameters;
  }
  async send(data, timeoutMillis) {
    const { agent, request } = await this._loadUtils();
    const headers = await this._parameters.headers();
    return sendWithHttp(request, this._parameters.url, headers, this._parameters.compression, this._parameters.userAgent, agent, data, timeoutMillis);
  }
  shutdown() {
  }
  async _loadUtils() {
    let utils = this._utils;
    if (utils === null) {
      const protocol = new URL(this._parameters.url).protocol;
      const [agent, request] = await Promise.all([this._parameters.agentFactory(protocol), requestFunctionFactory(protocol)]);
      utils = this._utils = {
        agent,
        request
      };
    }
    return utils;
  }
};
async function requestFunctionFactory(protocol) {
  const { request } = await (protocol === "http:" ? import("http") : import("https"));
  return request;
}
function createHttpExporterTransport(parameters) {
  return new HttpExporterTransport(parameters);
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/retrying-transport.mjs
var MAX_ATTEMPTS = 5;
var INITIAL_BACKOFF = 1e3;
var MAX_BACKOFF = 5e3;
var BACKOFF_MULTIPLIER = 1.5;
var JITTER = 0.2;
function getJitter() {
  return Math.random() * (2 * JITTER) - JITTER;
}
var RetryingTransport = class {
  _transport;
  constructor(transport) {
    this._transport = transport;
  }
  retry(data, timeoutMillis, inMillis) {
    return new Promise((resolve3, reject) => {
      setTimeout(() => {
        this._transport.send(data, timeoutMillis).then(resolve3, reject);
      }, inMillis);
    });
  }
  async send(data, timeoutMillis) {
    let attempts = MAX_ATTEMPTS;
    let nextBackoff = INITIAL_BACKOFF;
    const deadline = Date.now() + timeoutMillis;
    let result = await this._transport.send(data, timeoutMillis);
    while (result.status === "retryable" && attempts > 0) {
      attempts--;
      const backoff = Math.max(Math.min(nextBackoff * (1 + getJitter()), MAX_BACKOFF), 0);
      nextBackoff = nextBackoff * BACKOFF_MULTIPLIER;
      const retryInMillis = result.retryInMillis ?? backoff;
      const remainingTimeoutMillis = deadline - Date.now();
      if (retryInMillis > remainingTimeoutMillis) {
        diag.info(`Export retry time ${Math.round(retryInMillis)}ms exceeds remaining timeout ${Math.round(remainingTimeoutMillis)}ms, not retrying further.`);
        return result;
      }
      diag.verbose(`Scheduling export retry in ${Math.round(retryInMillis)}ms`);
      result = await this.retry(data, remainingTimeoutMillis, retryInMillis);
    }
    if (result.status === "success") diag.verbose(`Export succeeded after ${MAX_ATTEMPTS - attempts} retry attempts.`);
    else if (result.status === "retryable") diag.info(`Export failed after maximum retry attempts (${MAX_ATTEMPTS}).`);
    else diag.info(`Export failed with non-retryable error: ${result.error}`);
    return result;
  }
  shutdown() {
    return this._transport.shutdown();
  }
};
function createRetryingTransport(options) {
  return new RetryingTransport(options.transport);
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/platform/node/otlp-http-export-delegate.mjs
function createOtlpHttpExporterMetrics(metricsComponentType, exporterMetricsHelper, url, meterProvider) {
  return new ExporterMetrics({
    componentType: metricsComponentType,
    metricsHelper: exporterMetricsHelper,
    url,
    meterProvider,
    responseAttributesFromError: (error) => {
      if (!error) return { [ATTR_HTTP_RESPONSE_STATUS_CODE2]: 200 };
      if (!(error instanceof OTLPExporterError)) return {};
      return { [ATTR_HTTP_RESPONSE_STATUS_CODE2]: error.code };
    }
  });
}
function createOtlpHttpExportDelegate(options, serializer, metricsComponentType, exporterMetricsHelper, meterProvider) {
  return createOtlpExportDelegate({
    transport: createRetryingTransport({ transport: createHttpExporterTransport(options) }),
    serializer,
    promiseHandler: createBoundedQueueExportPromiseHandler(options),
    metrics: createOtlpHttpExporterMetrics(metricsComponentType, exporterMetricsHelper, options.url, meterProvider)
  }, { timeout: options.timeoutMillis });
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/configuration/shared-env-configuration.mjs
function parseAndValidateTimeoutFromEnv(timeoutEnvVar) {
  const envTimeout = getNumberFromEnv(timeoutEnvVar);
  if (envTimeout != null) {
    if (Number.isFinite(envTimeout) && envTimeout > 0) return envTimeout;
    diag.warn(`Configuration: ${timeoutEnvVar} is invalid, expected number greater than 0 (actual: ${envTimeout})`);
  }
}
function getTimeoutFromEnv(signalIdentifier) {
  const specificTimeout = parseAndValidateTimeoutFromEnv(`OTEL_EXPORTER_OTLP_${signalIdentifier}_TIMEOUT`);
  const nonSpecificTimeout = parseAndValidateTimeoutFromEnv("OTEL_EXPORTER_OTLP_TIMEOUT");
  return specificTimeout ?? nonSpecificTimeout;
}
function parseAndValidateCompressionFromEnv(compressionEnvVar) {
  const compression = getStringFromEnv(compressionEnvVar)?.trim();
  if (compression == null || compression === "none" || compression === "gzip") return compression;
  diag.warn(`Configuration: ${compressionEnvVar} is invalid, expected 'none' or 'gzip' (actual: '${compression}')`);
}
function getCompressionFromEnv(signalIdentifier) {
  const specificCompression = parseAndValidateCompressionFromEnv(`OTEL_EXPORTER_OTLP_${signalIdentifier}_COMPRESSION`);
  const nonSpecificCompression = parseAndValidateCompressionFromEnv("OTEL_EXPORTER_OTLP_COMPRESSION");
  return specificCompression ?? nonSpecificCompression;
}
function getSharedConfigurationFromEnvironment(signalIdentifier) {
  return {
    timeoutMillis: getTimeoutFromEnv(signalIdentifier),
    compression: getCompressionFromEnv(signalIdentifier)
  };
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/platform/node/configuration/otlp-node-http-env-configuration.mjs
import * as fs from "fs";
import * as path from "path";
function getStaticHeadersFromEnv(signalIdentifier) {
  const signalSpecificRawHeaders = getStringFromEnv(`OTEL_EXPORTER_OTLP_${signalIdentifier}_HEADERS`);
  const nonSignalSpecificRawHeaders = getStringFromEnv("OTEL_EXPORTER_OTLP_HEADERS");
  const signalSpecificHeaders = parseKeyPairsIntoRecord(signalSpecificRawHeaders);
  const nonSignalSpecificHeaders = parseKeyPairsIntoRecord(nonSignalSpecificRawHeaders);
  if (Object.keys(signalSpecificHeaders).length === 0 && Object.keys(nonSignalSpecificHeaders).length === 0) return;
  return Object.assign({}, parseKeyPairsIntoRecord(nonSignalSpecificRawHeaders), parseKeyPairsIntoRecord(signalSpecificRawHeaders));
}
function appendRootPathToUrlIfNeeded(url) {
  try {
    return new URL(url).toString();
  } catch {
    diag.warn(`Configuration: Could not parse environment-provided export URL: '${url}', falling back to undefined`);
    return;
  }
}
function appendResourcePathToUrl(url, path3) {
  try {
    new URL(url);
  } catch {
    diag.warn(`Configuration: Could not parse environment-provided export URL: '${url}', falling back to undefined`);
    return;
  }
  if (!url.endsWith("/")) url = url + "/";
  url += path3;
  try {
    new URL(url);
  } catch {
    diag.warn(`Configuration: Provided URL appended with '${path3}' is not a valid URL, using 'undefined' instead of '${url}'`);
    return;
  }
  return url;
}
function getNonSpecificUrlFromEnv(signalResourcePath) {
  const envUrl = getStringFromEnv("OTEL_EXPORTER_OTLP_ENDPOINT");
  if (envUrl === void 0) return;
  return appendResourcePathToUrl(envUrl, signalResourcePath);
}
function getSpecificUrlFromEnv(signalIdentifier) {
  const envUrl = getStringFromEnv(`OTEL_EXPORTER_OTLP_${signalIdentifier}_ENDPOINT`);
  if (envUrl === void 0) return;
  return appendRootPathToUrlIfNeeded(envUrl);
}
function readFileFromEnv(signalSpecificEnvVar, nonSignalSpecificEnvVar, warningMessage) {
  const signalSpecificPath = getStringFromEnv(signalSpecificEnvVar);
  const nonSignalSpecificPath = getStringFromEnv(nonSignalSpecificEnvVar);
  const filePath = signalSpecificPath ?? nonSignalSpecificPath;
  if (filePath != null) try {
    return fs.readFileSync(path.resolve(process.cwd(), filePath));
  } catch {
    diag.warn(warningMessage);
    return;
  }
  else return;
}
function getClientCertificateFromEnv(signalIdentifier) {
  return readFileFromEnv(`OTEL_EXPORTER_OTLP_${signalIdentifier}_CLIENT_CERTIFICATE`, "OTEL_EXPORTER_OTLP_CLIENT_CERTIFICATE", "Failed to read client certificate chain file");
}
function getClientKeyFromEnv(signalIdentifier) {
  return readFileFromEnv(`OTEL_EXPORTER_OTLP_${signalIdentifier}_CLIENT_KEY`, "OTEL_EXPORTER_OTLP_CLIENT_KEY", "Failed to read client certificate private key file");
}
function getRootCertificateFromEnv(signalIdentifier) {
  return readFileFromEnv(`OTEL_EXPORTER_OTLP_${signalIdentifier}_CERTIFICATE`, "OTEL_EXPORTER_OTLP_CERTIFICATE", "Failed to read root certificate file");
}
function getNodeHttpConfigurationFromEnvironment(signalIdentifier, signalResourcePath) {
  return {
    ...getSharedConfigurationFromEnvironment(signalIdentifier),
    url: getSpecificUrlFromEnv(signalIdentifier) ?? getNonSpecificUrlFromEnv(signalResourcePath),
    headers: wrapStaticHeadersInFunction(getStaticHeadersFromEnv(signalIdentifier)),
    agentFactory: httpAgentFactoryFromOptions({
      keepAlive: true,
      ca: getRootCertificateFromEnv(signalIdentifier),
      cert: getClientCertificateFromEnv(signalIdentifier),
      key: getClientKeyFromEnv(signalIdentifier)
    })
  };
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/configuration/convert-legacy-http-options.mjs
function convertLegacyHeaders(config) {
  if (typeof config.headers === "function") return config.headers;
  return wrapStaticHeadersInFunction(config.headers);
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-exporter-base/dist/platform/node/configuration/convert-legacy-node-http-options.mjs
function convertLegacyAgentOptions(config) {
  if (typeof config.httpAgentOptions === "function") return config.httpAgentOptions;
  let legacy = config.httpAgentOptions;
  if (config.keepAlive != null) legacy = {
    keepAlive: config.keepAlive,
    ...legacy
  };
  if (legacy != null) return httpAgentFactoryFromOptions(legacy);
  else return;
}
function convertLegacyHttpOptions(config, signalIdentifier, signalResourcePath, requiredHeaders) {
  if (config.metadata) diag.warn("Metadata cannot be set when using http");
  return mergeOtlpNodeHttpConfigurationWithDefaults({
    url: config.url,
    headers: convertLegacyHeaders(config),
    concurrencyLimit: config.concurrencyLimit,
    timeoutMillis: config.timeoutMillis,
    compression: config.compression,
    agentFactory: convertLegacyAgentOptions(config),
    userAgent: config.userAgent
  }, getNodeHttpConfigurationFromEnvironment(signalIdentifier, signalResourcePath), getNodeHttpConfigurationDefaults(requiredHeaders, signalResourcePath));
}

// ../../node_modules/.pnpm/@opentelemetry+exporter-trace-otlp-http@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-trace-otlp-http/dist/platform/node/OTLPTraceExporter.mjs
var OTLPTraceExporter = class extends OTLPExporterBase {
  constructor(config = {}) {
    super(createOtlpHttpExportDelegate(convertLegacyHttpOptions(config, "TRACES", "v1/traces", { "Content-Type": "application/json" }), JsonTraceSerializer, OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_SPAN_EXPORTER, TraceExporterMetricsHelper, config.selfObsMeterProvider));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/LogRecordImpl.mjs
var LogRecordImpl = class {
  resource;
  instrumentationScope;
  attributes = {};
  _hrTime;
  _hrTimeObserved;
  _spanContext;
  _severityText;
  _severityNumber;
  _body;
  _eventName;
  _attributesCount = 0;
  _droppedAttributesCount = 0;
  _isReadonly = false;
  _logRecordLimits;
  get hrTime() {
    return this._hrTime;
  }
  set hrTime(hrTime2) {
    if (this._isLogRecordReadonly()) return;
    this._hrTime = hrTime2;
  }
  get hrTimeObserved() {
    return this._hrTimeObserved;
  }
  set hrTimeObserved(hrTimeObserved) {
    if (this._isLogRecordReadonly()) return;
    this._hrTimeObserved = hrTimeObserved;
  }
  get spanContext() {
    return this._spanContext;
  }
  set spanContext(spanContext) {
    if (this._isLogRecordReadonly()) return;
    this._spanContext = spanContext;
  }
  set severityText(severityText) {
    if (this._isLogRecordReadonly()) return;
    this._severityText = severityText;
  }
  get severityText() {
    return this._severityText;
  }
  set severityNumber(severityNumber) {
    if (this._isLogRecordReadonly()) return;
    this._severityNumber = severityNumber;
  }
  get severityNumber() {
    return this._severityNumber;
  }
  set body(body) {
    if (this._isLogRecordReadonly()) return;
    this._body = body;
  }
  get body() {
    return this._body;
  }
  get eventName() {
    return this._eventName;
  }
  set eventName(eventName) {
    if (this._isLogRecordReadonly()) return;
    this._eventName = eventName;
  }
  get droppedAttributesCount() {
    return this._droppedAttributesCount;
  }
  constructor(_sharedState, instrumentationScope, logRecord) {
    const { timestamp, observedTimestamp, eventName, severityNumber, severityText, body, attributes = {}, exception, context: context2 } = logRecord;
    const now = Date.now();
    this._hrTime = timeInputToHrTime(timestamp ?? now);
    this._hrTimeObserved = timeInputToHrTime(observedTimestamp ?? now);
    if (context2) {
      const spanContext = trace.getSpanContext(context2);
      if (spanContext && isSpanContextValid(spanContext)) this._spanContext = spanContext;
    }
    this.severityNumber = severityNumber;
    this.severityText = severityText;
    this.body = body;
    this.resource = _sharedState.resource;
    this.instrumentationScope = instrumentationScope;
    this._logRecordLimits = _sharedState.logRecordLimits;
    this._eventName = eventName;
    this.setAttributes(attributes);
    if (exception != null) this._setException(exception);
  }
  setAttribute(key, value) {
    if (this._isLogRecordReadonly()) return this;
    const decision = maybeAddAttribute({
      key,
      value,
      attributes: this.attributes,
      limits: this._logRecordLimits,
      currentAttributesCount: this._attributesCount
    });
    if (decision === AddAttributeDecision.DROP_LIMIT_REACHED) {
      this._droppedAttributesCount++;
      if (this._droppedAttributesCount === 1) diag.warn("Dropping extra attributes.");
    } else if (decision === AddAttributeDecision.ADD_NEW) this._attributesCount++;
    return this;
  }
  setAttributes(attributes) {
    for (const [k, v] of Object.entries(attributes)) this.setAttribute(k, v);
    return this;
  }
  setBody(body) {
    this.body = body;
    return this;
  }
  setEventName(eventName) {
    this.eventName = eventName;
    return this;
  }
  setSeverityNumber(severityNumber) {
    this.severityNumber = severityNumber;
    return this;
  }
  setSeverityText(severityText) {
    this.severityText = severityText;
    return this;
  }
  /**
  * @internal
  * A LogRecordProcessor may freely modify logRecord for the duration of the OnEmit call.
  * If logRecord is needed after OnEmit returns (i.e. for asynchronous processing) only reads are permitted.
  */
  _makeReadonly() {
    this._isReadonly = true;
  }
  _setException(exception) {
    let hasMinimumAttributes = false;
    if (typeof exception === "string" || typeof exception === "number") {
      if (!Object.hasOwn(this.attributes, ATTR_EXCEPTION_MESSAGE)) this.setAttribute(ATTR_EXCEPTION_MESSAGE, String(exception));
      hasMinimumAttributes = true;
    } else if (exception && typeof exception === "object") {
      const exceptionObj = exception;
      if (exceptionObj.code) {
        if (!Object.hasOwn(this.attributes, ATTR_EXCEPTION_TYPE)) this.setAttribute(ATTR_EXCEPTION_TYPE, exceptionObj.code.toString());
        hasMinimumAttributes = true;
      } else if (exceptionObj.name) {
        if (!Object.hasOwn(this.attributes, ATTR_EXCEPTION_TYPE)) this.setAttribute(ATTR_EXCEPTION_TYPE, exceptionObj.name);
        hasMinimumAttributes = true;
      }
      if (exceptionObj.message) {
        if (!Object.hasOwn(this.attributes, ATTR_EXCEPTION_MESSAGE)) this.setAttribute(ATTR_EXCEPTION_MESSAGE, exceptionObj.message);
        hasMinimumAttributes = true;
      }
      if (exceptionObj.stack) {
        if (!Object.hasOwn(this.attributes, ATTR_EXCEPTION_STACKTRACE)) this.setAttribute(ATTR_EXCEPTION_STACKTRACE, exceptionObj.stack);
        hasMinimumAttributes = true;
      }
    }
    if (!hasMinimumAttributes) diag.warn(`Failed to record an exception ${exception}`);
  }
  _isLogRecordReadonly() {
    if (this._isReadonly) diag.warn("Can not execute the operation on emitted log record");
    return this._isReadonly;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/Logger.mjs
var Logger$1 = class {
  _instrumentationScope;
  _sharedState;
  _loggerConfig;
  constructor(instrumentationScope, sharedState) {
    this._instrumentationScope = instrumentationScope;
    this._sharedState = sharedState;
    this._loggerConfig = this._sharedState.getLoggerConfig(this._instrumentationScope);
  }
  emit(logRecord) {
    const currentContext = logRecord.context || context.active();
    if (!this.enabled(logRecord)) return;
    const logRecordInstance = new LogRecordImpl(this._sharedState, this._instrumentationScope, {
      context: currentContext,
      ...logRecord
    });
    this._sharedState.loggerMetrics.emitLog();
    this._sharedState.activeProcessor.onEmit(logRecordInstance, currentContext);
    logRecordInstance._makeReadonly();
  }
  enabled(options) {
    if (this._sharedState.hasShutdown) return false;
    const loggerConfig = this._loggerConfig;
    if (!loggerConfig.enabled) return false;
    const severityNumber = options?.severityNumber;
    if (typeof severityNumber === "number" && severityNumber !== SeverityNumber.UNSPECIFIED && severityNumber < loggerConfig.minimumSeverity) return false;
    const currentContext = options?.context || context.active();
    if (loggerConfig.traceBased) {
      const spanContext = trace.getSpanContext(currentContext);
      if (spanContext && isSpanContextValid(spanContext)) {
        if (!((spanContext.traceFlags & TraceFlags.SAMPLED) === TraceFlags.SAMPLED)) return false;
      }
    }
    const enabledOpts = {
      context: currentContext,
      instrumentationScope: this._instrumentationScope,
      severityNumber: options?.severityNumber,
      eventName: options?.eventName
    };
    for (const processor of this._sharedState.processors) if (!processor.enabled || processor.enabled(enabledOpts)) return true;
    return false;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/internal/utils.mjs
function normalizeAnyValue(value) {
  if (value === void 0) return ["u", null];
  if (value === null) return ["n", null];
  const valueType = typeof value;
  if (valueType === "string") return ["s", value];
  if (valueType === "boolean") return ["b", value];
  if (valueType === "number") {
    if (Number.isNaN(value)) return ["nan", null];
    if (value === Infinity) return ["inf", null];
    if (value === -Infinity) return ["-inf", null];
    if (Object.is(value, -0)) return ["n0", null];
    return ["d", value];
  }
  if (value instanceof Uint8Array) return ["bytes", Array.from(value)];
  if (Array.isArray(value)) return ["arr", value.map(normalizeAnyValue)];
  return ["map", Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, normalizeAnyValue(v)])];
}
function getInstrumentationScopeKey(scope) {
  return JSON.stringify([
    scope.name,
    scope.version || "",
    scope.schemaUrl || "",
    normalizeAnyValue(scope.attributes ?? {}),
    scope.droppedAttributesCount ?? 0
  ]);
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/export/NoopLogRecordProcessor.mjs
var NoopLogRecordProcessor = class {
  forceFlush() {
    return Promise.resolve();
  }
  onEmit(_logRecord, _context) {
  }
  shutdown() {
    return Promise.resolve();
  }
  enabled(_options) {
    return false;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/MultiLogRecordProcessor.mjs
var MultiLogRecordProcessor = class {
  processors;
  constructor(processors) {
    this.processors = processors;
  }
  async forceFlush(options) {
    const timeout = options?.timeoutMillis ?? 3e4;
    await Promise.all(this.processors.map((processor) => callWithTimeout(processor.forceFlush(), timeout)));
  }
  onEmit(logRecord, context2) {
    this.processors.forEach((processors) => processors.onEmit(logRecord, context2));
  }
  async shutdown() {
    await Promise.all(this.processors.map((processor) => processor.shutdown()));
  }
  enabled(options) {
    for (const processor of this.processors) if (!processor.enabled || processor.enabled(options)) return true;
    return false;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/semconv.mjs
var METRIC_OTEL_SDK_LOG_CREATED = "otel.sdk.log.created";
var METRIC_OTEL_SDK_PROCESSOR_LOG_PROCESSED = "otel.sdk.processor.log.processed";
var METRIC_OTEL_SDK_PROCESSOR_LOG_QUEUE_CAPACITY = "otel.sdk.processor.log.queue.capacity";
var METRIC_OTEL_SDK_PROCESSOR_LOG_QUEUE_SIZE = "otel.sdk.processor.log.queue.size";
var ATTR_OTEL_COMPONENT_NAME3 = "otel.component.name";
var ATTR_OTEL_COMPONENT_TYPE3 = "otel.component.type";
var OTEL_COMPONENT_TYPE_VALUE_BATCHING_LOG_PROCESSOR = "batching_log_processor";
var OTEL_COMPONENT_TYPE_VALUE_SIMPLE_LOG_PROCESSOR = "simple_log_processor";
var ATTR_ERROR_TYPE4 = "error.type";

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/LoggerMetrics.mjs
var LoggerMetrics = class {
  createdLogs;
  constructor(meter) {
    this.createdLogs = meter.createCounter(METRIC_OTEL_SDK_LOG_CREATED, {
      unit: "{log_record}",
      description: "The number of logs submitted to enabled SDK Loggers."
    });
  }
  emitLog() {
    this.createdLogs.add(1);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/version.mjs
var VERSION5 = "3.1.1";

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/internal/LoggerProviderSharedState.mjs
var DEFAULT_LOGGER_CONFIG = {
  enabled: true,
  minimumSeverity: SeverityNumber.UNSPECIFIED,
  traceBased: false
};
var DEFAULT_LOGGER_CONFIGURATOR = () => ({ ...DEFAULT_LOGGER_CONFIG });
var LoggerProviderSharedState = class {
  loggers = /* @__PURE__ */ new Map();
  activeProcessor;
  registeredLogRecordProcessors = [];
  resource;
  logRecordLimits;
  processors;
  loggerMetrics;
  hasShutdown = false;
  _loggerConfigurator;
  _loggerConfigs = /* @__PURE__ */ new Map();
  constructor(resource, logRecordLimits, processors, loggerConfigurator, meterProvider) {
    this.resource = resource;
    this.logRecordLimits = logRecordLimits;
    this.processors = processors;
    if (processors.length > 0) {
      this.registeredLogRecordProcessors = processors;
      this.activeProcessor = new MultiLogRecordProcessor(this.registeredLogRecordProcessors);
    } else this.activeProcessor = new NoopLogRecordProcessor();
    this._loggerConfigurator = loggerConfigurator ?? DEFAULT_LOGGER_CONFIGURATOR;
    const meter = meterProvider ? meterProvider.getMeter("@opentelemetry/sdk-logs", VERSION5) : createNoopMeter();
    this.loggerMetrics = new LoggerMetrics(meter);
  }
  /**
  * Get the LoggerConfig for a given instrumentation scope.
  * Uses the LoggerConfigurator function to compute the config on first access
  * and caches the result.
  *
  * @experimental This feature is in development as per the OpenTelemetry specification.
  */
  getLoggerConfig(instrumentationScope) {
    const key = getInstrumentationScopeKey(instrumentationScope);
    let config = this._loggerConfigs.get(key);
    if (config) return config;
    config = this._loggerConfigurator(instrumentationScope);
    this._loggerConfigs.set(key, config);
    return config;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/LoggerProvider.mjs
var LoggerProvider$1 = class {
  _shutdownOnce;
  _sharedState;
  constructor(config = {}) {
    const mergedConfig = {
      resource: config.resource ?? defaultResource(),
      logRecordLimits: {
        attributeCountLimit: config.logRecordLimits?.attributeCountLimit ?? 128,
        attributeValueLengthLimit: config.logRecordLimits?.attributeValueLengthLimit ?? Infinity
      },
      loggerConfigurator: config.loggerConfigurator ?? DEFAULT_LOGGER_CONFIGURATOR,
      processors: config.processors ?? [],
      meterProvider: config.meterProvider
    };
    this._sharedState = new LoggerProviderSharedState(mergedConfig.resource, mergedConfig.logRecordLimits, mergedConfig.processors, mergedConfig.loggerConfigurator, mergedConfig.meterProvider);
    this._shutdownOnce = new BindOnceFuture(this._shutdown, this);
  }
  /**
  * Get a logger with the configuration of the LoggerProvider.
  */
  getLogger(name, version, options) {
    if (this._shutdownOnce.isCalled) {
      diag.warn("A shutdown LoggerProvider cannot provide a Logger");
      return createNoopLogger();
    }
    if (!name) diag.warn("Logger requested without instrumentation scope name.");
    const instrumentationScope = {
      name: name || "unknown",
      version,
      schemaUrl: options?.schemaUrl,
      ...cleanSimpleAttributes(options?.attributes, this._sharedState.logRecordLimits)
    };
    const key = getInstrumentationScopeKey(instrumentationScope);
    if (!this._sharedState.loggers.has(key)) this._sharedState.loggers.set(key, new Logger$1(instrumentationScope, this._sharedState));
    return this._sharedState.loggers.get(key);
  }
  /**
  * Notifies all registered LogRecordProcessor to flush any buffered data.
  *
  * Returns a promise which is resolved when all flushes are complete.
  */
  forceFlush(options) {
    if (this._shutdownOnce.isCalled) {
      diag.warn("invalid attempt to force flush after LoggerProvider shutdown");
      return this._shutdownOnce.promise;
    }
    return this._sharedState.activeProcessor.forceFlush(options);
  }
  /**
  * Flush all buffered data and shut down the LoggerProvider and all registered
  * LogRecordProcessor.
  *
  * Returns a promise which is resolved when all flushes are complete.
  */
  shutdown() {
    if (this._shutdownOnce.isCalled) {
      diag.warn("shutdown may only be called once per LoggerProvider");
      return this._shutdownOnce.promise;
    }
    return this._shutdownOnce.call();
  }
  _shutdown() {
    this._sharedState.hasShutdown = true;
    return this._sharedState.activeProcessor.shutdown();
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/export/ConsoleLogRecordExporter.mjs
var ConsoleLogRecordExporter = class {
  /**
  * Export logs.
  * @param logs
  * @param resultCallback
  */
  export(logs2, resultCallback) {
    this._sendLogRecords(logs2, resultCallback);
  }
  /**
  * ForceFlush the exporter.
  * No-op for {@link ConsoleLogRecordExporter}
  */
  async forceFlush() {
  }
  /**
  * Shutdown the exporter.
  */
  async shutdown() {
  }
  /**
  * converts logRecord info into more readable format
  * @param logRecord
  */
  _exportInfo(logRecord) {
    return {
      resource: { attributes: logRecord.resource.attributes },
      instrumentationScope: logRecord.instrumentationScope,
      timestamp: hrTimeToMicroseconds(logRecord.hrTime),
      traceId: logRecord.spanContext?.traceId,
      spanId: logRecord.spanContext?.spanId,
      traceFlags: logRecord.spanContext?.traceFlags,
      severityText: logRecord.severityText,
      severityNumber: logRecord.severityNumber,
      eventName: logRecord.eventName,
      body: logRecord.body,
      attributes: logRecord.attributes
    };
  }
  /**
  * Showing logs  in console
  * @param logRecords
  * @param done
  */
  _sendLogRecords(logRecords, done) {
    for (const logRecord of logRecords) console.dir(this._exportInfo(logRecord), { depth: 3 });
    done?.({ code: ExportResultCode.SUCCESS });
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/export/LogRecordProcessorMetrics.mjs
var componentCounter3 = /* @__PURE__ */ new Map();
var LogRecordProcessorMetrics = class {
  processedLogs;
  queueSize;
  queueSizeCallback;
  standardAttrs;
  droppedAttrs;
  constructor(componentType, meter, queueConfig) {
    const counter = componentCounter3.get(componentType) ?? 0;
    componentCounter3.set(componentType, counter + 1);
    this.standardAttrs = {
      [ATTR_OTEL_COMPONENT_TYPE3]: componentType,
      [ATTR_OTEL_COMPONENT_NAME3]: `${componentType}/${counter}`
    };
    this.droppedAttrs = {
      ...this.standardAttrs,
      [ATTR_ERROR_TYPE4]: "queue_full"
    };
    this.processedLogs = meter.createCounter(METRIC_OTEL_SDK_PROCESSOR_LOG_PROCESSED, {
      unit: "{log_record}",
      description: "The number of log records for which the processing has finished, either successful or failed."
    });
    if (queueConfig) {
      const { capacity, getQueueSize } = queueConfig;
      meter.createUpDownCounter(METRIC_OTEL_SDK_PROCESSOR_LOG_QUEUE_CAPACITY, {
        unit: "{log_record}",
        description: "The maximum number of log records the queue of a given instance of an SDK log processor can hold."
      }).add(capacity, this.standardAttrs);
      this.queueSize = meter.createObservableUpDownCounter(METRIC_OTEL_SDK_PROCESSOR_LOG_QUEUE_SIZE, {
        unit: "{log_record}",
        description: "The number of log records in the queue of a given instance of an SDK log processor."
      });
      this.queueSizeCallback = (result) => result.observe(getQueueSize(), this.standardAttrs);
      this.queueSize.addCallback(this.queueSizeCallback);
    }
  }
  dropLogs(count) {
    this.processedLogs.add(count, this.droppedAttrs);
  }
  finishLogs(count, error) {
    if (!error) {
      this.processedLogs.add(count, this.standardAttrs);
      return;
    }
    const attrs = {
      ...this.standardAttrs,
      [ATTR_ERROR_TYPE4]: error.name
    };
    this.processedLogs.add(count, attrs);
  }
  shutdown() {
    if (this.queueSize && this.queueSizeCallback) this.queueSize.removeCallback(this.queueSizeCallback);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/export/SimpleLogRecordProcessor.mjs
var SimpleLogRecordProcessor = class {
  _exporter;
  _metrics;
  _shutdownOnce;
  _unresolvedExports;
  constructor(options) {
    this._exporter = options.exporter;
    this._shutdownOnce = new BindOnceFuture(this._shutdown, this);
    this._unresolvedExports = /* @__PURE__ */ new Set();
    const meter = options?.selfObsMeterProvider ? options.selfObsMeterProvider.getMeter("@opentelemetry/sdk-logs") : createNoopMeter();
    this._metrics = new LogRecordProcessorMetrics(OTEL_COMPONENT_TYPE_VALUE_SIMPLE_LOG_PROCESSOR, meter);
  }
  onEmit(logRecord, _context) {
    if (this._shutdownOnce.isCalled) return;
    const doExport = () => internal._export(this._exporter, [logRecord]).then((result) => {
      this._metrics.finishLogs(1, result.error);
      if (result.code !== ExportResultCode.SUCCESS) globalErrorHandler(result.error ?? /* @__PURE__ */ new Error(`SimpleLogRecordProcessor: log record export failed (status ${result})`));
    }).catch(globalErrorHandler);
    if (logRecord.resource.asyncAttributesPending) {
      const exportPromise = logRecord.resource.waitForAsyncAttributes?.().then(() => {
        this._unresolvedExports.delete(exportPromise);
        return doExport();
      }, globalErrorHandler);
      if (exportPromise != null) this._unresolvedExports.add(exportPromise);
    } else doExport();
  }
  async forceFlush() {
    await Promise.all(Array.from(this._unresolvedExports));
  }
  shutdown() {
    return this._shutdownOnce.call();
  }
  _shutdown() {
    this._metrics.shutdown();
    return this._exporter.shutdown();
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/export/BatchLogRecordProcessorBase.mjs
async function waitForResources(logRecords) {
  let pendingResources = null;
  for (let i = 0, len = logRecords.length; i < len; i++) {
    const resource = logRecords[i].resource;
    if (resource.asyncAttributesPending && resource.waitForAsyncAttributes) {
      pendingResources ??= /* @__PURE__ */ new Set();
      pendingResources.add(resource);
    }
  }
  if (pendingResources !== null) await Promise.all(Array.from(pendingResources, (resource) => resource.waitForAsyncAttributes?.()));
}
var ExportOperation = class {
  _exportCompleted;
  _exportScheduledPromise;
  _metrics;
  _exportScheduledResolve;
  constructor(exporter, logRecords, exportTimeoutMillis, metrics2) {
    this._exportScheduledPromise = new Promise((resolve3) => {
      this._exportScheduledResolve = resolve3;
    });
    this._exportCompleted = this._executeExport(exporter, logRecords, exportTimeoutMillis);
    this._metrics = metrics2;
  }
  /** Get the promise that resolves when the export completes */
  get exportCompleted() {
    return this._exportCompleted;
  }
  /** Get the promise that resolves when exporter.export() has been called */
  get exportScheduled() {
    return this._exportScheduledPromise;
  }
  async _executeExport(exporter, logRecords, exportTimeoutMillis) {
    try {
      await waitForResources(logRecords);
      await context.with(suppressTracing(context.active()), async () => {
        return this._exportWithTimeout(exporter, logRecords, exportTimeoutMillis);
      });
    } catch (e) {
      globalErrorHandler(e);
      this._exportScheduledResolve();
    }
  }
  async _exportWithTimeout(exporter, logRecords, exportTimeoutMillis) {
    return new Promise((resolve3, reject) => {
      const timer = setTimeout(() => {
        reject(/* @__PURE__ */ new Error("Timeout"));
      }, exportTimeoutMillis);
      exporter.export(logRecords, (result) => {
        this._metrics.finishLogs(logRecords.length, result.error);
        clearTimeout(timer);
        if (result.code === ExportResultCode.SUCCESS) resolve3();
        else reject(result.error ?? /* @__PURE__ */ new Error("BatchLogRecordProcessor: log record export failed"));
      });
      this._exportScheduledResolve();
    });
  }
};
var BatchLogRecordProcessorBase = class {
  _maxExportBatchSize;
  _maxQueueSize;
  _scheduledDelayMillis;
  _exportTimeoutMillis;
  _exporter;
  _metrics;
  _currentExport = null;
  _finishedLogRecords = [];
  _timer;
  _shutdownOnce;
  _flushing = false;
  constructor(options) {
    this._exporter = options.exporter;
    this._maxExportBatchSize = options.maxExportBatchSize ?? 512;
    this._maxQueueSize = options.maxQueueSize ?? 2048;
    this._scheduledDelayMillis = options.scheduledDelayMillis ?? 1e3;
    this._exportTimeoutMillis = options.exportTimeoutMillis ?? 3e4;
    this._shutdownOnce = new BindOnceFuture(this._shutdown, this);
    if (this._maxExportBatchSize > this._maxQueueSize) {
      diag.warn("BatchLogRecordProcessor: maxExportBatchSize must be smaller or equal to maxQueueSize, setting maxExportBatchSize to match maxQueueSize");
      this._maxExportBatchSize = this._maxQueueSize;
    }
    const meter = options?.selfObsMeterProvider ? options.selfObsMeterProvider.getMeter("@opentelemetry/sdk-logs") : createNoopMeter();
    this._metrics = new LogRecordProcessorMetrics(OTEL_COMPONENT_TYPE_VALUE_BATCHING_LOG_PROCESSOR, meter, {
      capacity: this._maxQueueSize,
      getQueueSize: () => this._finishedLogRecords.length
    });
  }
  onEmit(logRecord) {
    if (this._shutdownOnce.isCalled) return;
    this._addToBuffer(logRecord);
  }
  forceFlush() {
    if (this._shutdownOnce.isCalled) return this._shutdownOnce.promise;
    return this._flushAll();
  }
  /** Add a LogRecord in the buffer. */
  _addToBuffer(logRecord) {
    if (this._finishedLogRecords.length >= this._maxQueueSize) {
      this._metrics.dropLogs(1);
      return;
    }
    this._finishedLogRecords.push(logRecord);
    this._maybeStartTimer();
  }
  shutdown() {
    return this._shutdownOnce.call();
  }
  async _shutdown() {
    this.onShutdown();
    await this._flushAll();
    this._metrics.shutdown();
    await this._exporter.shutdown();
  }
  /**
  * Send all LogRecords to the exporter respecting the batch size limit
  * This function is used only on forceFlush or shutdown,
  * for all other cases _exportOneBatch should be used
  * */
  async _flushAll() {
    if (this._flushing) return;
    this._flushing = true;
    let toFlush = this._finishedLogRecords;
    this._finishedLogRecords = [];
    this._clearTimer();
    const inFlight = this._currentExport;
    if (inFlight !== null) {
      await this._exporter.forceFlush();
      await inFlight.exportCompleted;
      this._currentExport = null;
    }
    while (toFlush.length > 0) {
      let batch;
      if (toFlush.length <= this._maxExportBatchSize) {
        batch = toFlush;
        toFlush = [];
      } else batch = toFlush.splice(0, this._maxExportBatchSize);
      const exportOp = new ExportOperation(this._exporter, batch, this._exportTimeoutMillis, this._metrics);
      this._currentExport = exportOp;
      try {
        await exportOp.exportScheduled;
        await this._exporter.forceFlush();
        await exportOp.exportCompleted;
      } catch (e) {
        globalErrorHandler(e);
      } finally {
        this._currentExport = null;
      }
    }
    this._flushing = false;
    this._maybeStartTimer();
  }
  /**
  * Extracts one batch from the buffer.
  * Returns null if buffer is empty.
  */
  _extractBatch() {
    if (this._finishedLogRecords.length === 0) return null;
    if (this._finishedLogRecords.length <= this._maxExportBatchSize) {
      const batch = this._finishedLogRecords;
      this._finishedLogRecords = [];
      return batch;
    } else return this._finishedLogRecords.splice(0, this._maxExportBatchSize);
  }
  _exportOneBatch() {
    this._clearTimer();
    const logRecords = this._extractBatch();
    if (logRecords === null) return;
    const exportOp = new ExportOperation(this._exporter, logRecords, this._exportTimeoutMillis, this._metrics);
    this._currentExport = exportOp;
    exportOp.exportCompleted.then(() => {
      this._currentExport = null;
      this._maybeStartTimer();
    }).catch((error) => {
      this._currentExport = null;
      globalErrorHandler(error);
      this._maybeStartTimer();
    });
  }
  _maybeStartTimer() {
    if (this._shutdownOnce.isCalled) return;
    if (this._flushing) return;
    if (this._finishedLogRecords.length === 0) return;
    if (this._currentExport !== null) return;
    if (this._finishedLogRecords.length >= this._maxExportBatchSize) {
      this._exportOneBatch();
      return;
    }
    if (this._timer !== void 0) return;
    this._timer = setTimeout(() => {
      this._timer = void 0;
      this._exportOneBatch();
    }, this._scheduledDelayMillis);
    unrefTimer2(this._timer);
  }
  _clearTimer() {
    if (this._timer !== void 0) {
      clearTimeout(this._timer);
      this._timer = void 0;
    }
  }
};
function unrefTimer2(timer) {
  const handle = timer;
  if (typeof handle !== "number") handle.unref?.();
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-logs@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-logs/dist/platform/node/export/BatchLogRecordProcessor.mjs
var BatchLogRecordProcessor = class extends BatchLogRecordProcessorBase {
  onShutdown() {
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/sampler/AlwaysOffSampler.mjs
var AlwaysOffSampler = class {
  shouldSample() {
    return { decision: 0 };
  }
  toString() {
    return "AlwaysOffSampler";
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/sampler/AlwaysOnSampler.mjs
var AlwaysOnSampler = class {
  shouldSample() {
    return { decision: 2 };
  }
  toString() {
    return "AlwaysOnSampler";
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/sampler/ParentBasedSampler.mjs
var ParentBasedSampler = class {
  _root;
  _remoteParentSampled;
  _remoteParentNotSampled;
  _localParentSampled;
  _localParentNotSampled;
  constructor(config) {
    this._root = config.root;
    if (!this._root) {
      globalErrorHandler(/* @__PURE__ */ new Error("ParentBasedSampler must have a root sampler configured"));
      this._root = new AlwaysOnSampler();
    }
    this._remoteParentSampled = config.remoteParentSampled ?? new AlwaysOnSampler();
    this._remoteParentNotSampled = config.remoteParentNotSampled ?? new AlwaysOffSampler();
    this._localParentSampled = config.localParentSampled ?? new AlwaysOnSampler();
    this._localParentNotSampled = config.localParentNotSampled ?? new AlwaysOffSampler();
  }
  shouldSample(context2, traceId, spanName, spanKind, attributes, links) {
    const parentContext = trace.getSpanContext(context2);
    if (!parentContext || !isSpanContextValid(parentContext)) return this._root.shouldSample(context2, traceId, spanName, spanKind, attributes, links);
    if (parentContext.isRemote) {
      if (parentContext.traceFlags & TraceFlags.SAMPLED) return this._remoteParentSampled.shouldSample(context2, traceId, spanName, spanKind, attributes, links);
      return this._remoteParentNotSampled.shouldSample(context2, traceId, spanName, spanKind, attributes, links);
    }
    if (parentContext.traceFlags & TraceFlags.SAMPLED) return this._localParentSampled.shouldSample(context2, traceId, spanName, spanKind, attributes, links);
    return this._localParentNotSampled.shouldSample(context2, traceId, spanName, spanKind, attributes, links);
  }
  toString() {
    return `ParentBased{root=${this._root.toString()}, remoteParentSampled=${this._remoteParentSampled.toString()}, remoteParentNotSampled=${this._remoteParentNotSampled.toString()}, localParentSampled=${this._localParentSampled.toString()}, localParentNotSampled=${this._localParentNotSampled.toString()}}`;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/inspect.mjs
var inspectCustom = /* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom");
function settledResourceAttributes(resource) {
  const attrs = {};
  for (const [k, v] of resource.getRawAttributes()) {
    if (typeof v?.then === "function") continue;
    if (v != null) attrs[k] ??= v;
  }
  return attrs;
}
function formatInspect(className, payload, depth, options, inspect2) {
  if (typeof depth === "number" && depth < 0) {
    const tag = `[${className}]`;
    return options?.stylize ? options.stylize(tag, "special") : tag;
  }
  if (typeof inspect2 !== "function" || !options) return payload;
  return `${className} ${inspect2(payload, {
    ...options,
    depth: options.depth == null ? options.depth : options.depth - 1
  })}`;
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/enums.mjs
var ExceptionEventName = "exception";

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/Span.mjs
var SpanImpl = class {
  _spanContext;
  kind;
  parentSpanContext;
  attributes;
  links = [];
  events = [];
  startTime;
  resource;
  instrumentationScope;
  _droppedAttributesCount = 0;
  _droppedEventsCount = 0;
  _droppedLinksCount = 0;
  _attributesCount = 0;
  name;
  status = { code: SpanStatusCode.UNSET };
  endTime = [0, 0];
  _ended = false;
  _duration = [-1, -1];
  _spanProcessor;
  _spanLimits;
  _recordEndMetrics;
  _performanceStartTime;
  _performanceOffset;
  _startTimeProvided;
  /**
  * Constructs a new SpanImpl instance.
  *
  * `opts.attributes` must already have been sanitized by caller.
  * `attributes` in `opts.links` must already have been sanitized by caller.
  * These are typically required anyway to pass sanitized details to a
  * *sampler* before span creation.
  */
  constructor(opts) {
    const now = Date.now();
    this._spanContext = opts.spanContext;
    this._performanceStartTime = performance.now();
    this._performanceOffset = now - (this._performanceStartTime + performance.timeOrigin);
    this._startTimeProvided = opts.startTime != null;
    this._spanLimits = opts.spanLimits;
    this._spanProcessor = opts.spanProcessor;
    this.name = opts.name;
    this.parentSpanContext = opts.parentSpanContext;
    this.kind = opts.kind;
    this.startTime = this._getTime(opts.startTime ?? now);
    this.resource = opts.resource;
    this.instrumentationScope = opts.scope;
    this._recordEndMetrics = opts.recordEndMetrics;
    if (opts.links) {
      const { linkCountLimit } = this._spanLimits;
      if (opts.links.length > linkCountLimit) {
        this.links = opts.links.slice(opts.links.length - linkCountLimit, opts.links.length);
        this._droppedLinksCount = opts.links.length - linkCountLimit;
      } else {
        this.links = opts.links;
        this._droppedLinksCount = 0;
      }
    }
    this.attributes = opts.attributes ?? {};
    this._attributesCount = Object.keys(this.attributes).length;
    this._droppedAttributesCount = opts.droppedAttributesCount ?? 0;
    this._spanProcessor.onStart(this, opts.context);
  }
  spanContext() {
    return this._spanContext;
  }
  setAttribute(key, value) {
    if (this._isSpanEnded()) return this;
    const decision = maybeAddAttribute({
      key,
      value,
      attributes: this.attributes,
      limits: this._spanLimits,
      currentAttributesCount: this._attributesCount
    });
    if (decision === AddAttributeDecision.DROP_LIMIT_REACHED) {
      this._droppedAttributesCount++;
      if (this._droppedAttributesCount === 1) diag.warn("Dropping extra attributes.");
    } else if (decision === AddAttributeDecision.ADD_NEW) this._attributesCount++;
    return this;
  }
  setAttributes(attributes) {
    for (const key in attributes) if (Object.prototype.hasOwnProperty.call(attributes, key)) this.setAttribute(key, attributes[key]);
    return this;
  }
  /**
  *
  * @param name Span event name
  * @param [attributesOrStartTime] Attributes or start time
  *     if type is {@type TimeInput} and 3rd param is undefined.
  *     Only "simple" value types are supported for span event attributes
  *     (string, number, boolean, homogeneous array of these primitive types).
  *     See OTEP 4485 and `cleanSimpleAttributes()` in `@opentelemetry/core`.
  * @param [timeStamp] Specified time stamp for the event
  */
  addEvent(name, attributesOrStartTime, timeStamp) {
    if (this._isSpanEnded()) return this;
    const { eventCountLimit } = this._spanLimits;
    if (eventCountLimit === 0) {
      diag.warn("No events allowed.");
      this._droppedEventsCount++;
      return this;
    }
    if (eventCountLimit !== void 0 && this.events.length >= eventCountLimit) {
      if (this._droppedEventsCount === 0) diag.debug("Dropping extra events.");
      this.events.shift();
      this._droppedEventsCount++;
    }
    if (isTimeInput(attributesOrStartTime)) {
      if (!isTimeInput(timeStamp)) timeStamp = attributesOrStartTime;
      attributesOrStartTime = void 0;
    }
    this.events.push({
      name,
      time: this._getTime(timeStamp),
      ...cleanSimpleAttributes(attributesOrStartTime, {
        attributeCountLimit: this._spanLimits.attributePerEventCountLimit,
        attributeValueLengthLimit: this._spanLimits.attributeValueLengthLimit
      })
    });
    return this;
  }
  addLink(link) {
    if (this._isSpanEnded()) return this;
    const { linkCountLimit } = this._spanLimits;
    if (linkCountLimit === 0) {
      this._droppedLinksCount++;
      return this;
    }
    if (linkCountLimit !== void 0 && this.links.length >= linkCountLimit) {
      if (this._droppedLinksCount === 0) diag.debug("Dropping extra links.");
      this.links.shift();
      this._droppedLinksCount++;
    }
    this.links.push({
      context: link.context,
      ...cleanAttributes(link.attributes, {
        attributeCountLimit: this._spanLimits.attributePerLinkCountLimit,
        attributeValueLengthLimit: this._spanLimits.attributeValueLengthLimit
      })
    });
    return this;
  }
  addLinks(links) {
    for (const link of links) this.addLink(link);
    return this;
  }
  setStatus(status) {
    if (this._isSpanEnded()) return this;
    if (status.code === SpanStatusCode.UNSET) return this;
    if (this.status.code === SpanStatusCode.OK) return this;
    const newStatus = { code: status.code };
    if (status.code === SpanStatusCode.ERROR) {
      if (typeof status.message === "string") newStatus.message = status.message;
      else if (status.message != null) diag.warn(`Dropping invalid status.message of type '${typeof status.message}', expected 'string'`);
    }
    this.status = newStatus;
    return this;
  }
  updateName(name) {
    if (this._isSpanEnded()) return this;
    this.name = name;
    return this;
  }
  end(endTime) {
    if (this._isSpanEnded()) {
      diag.error(`${this.name} ${this._spanContext.traceId}-${this._spanContext.spanId} - You can only call end() on a span once.`);
      return;
    }
    this.endTime = this._getTime(endTime);
    this._duration = hrTimeDuration(this.startTime, this.endTime);
    if (this._duration[0] < 0) {
      diag.warn("Inconsistent start and end time, startTime > endTime. Setting span duration to 0ms.", this.startTime, this.endTime);
      this.endTime = this.startTime.slice();
      this._duration = [0, 0];
    }
    if (this._droppedEventsCount > 0) diag.warn(`Dropped ${this._droppedEventsCount} events because eventCountLimit reached`);
    if (this._droppedLinksCount > 0) diag.warn(`Dropped ${this._droppedLinksCount} links because linkCountLimit reached`);
    if (this._spanProcessor.onEnding) this._spanProcessor.onEnding(this);
    this._recordEndMetrics?.();
    this._ended = true;
    this._spanProcessor.onEnd(this);
  }
  _getTime(inp) {
    if (typeof inp === "number" && inp <= performance.now()) return hrTime(inp + this._performanceOffset);
    if (typeof inp === "number") return millisToHrTime(inp);
    if (inp instanceof Date) return millisToHrTime(inp.getTime());
    if (isTimeInputHrTime(inp)) return inp;
    if (this._startTimeProvided) return millisToHrTime(Date.now());
    const msDuration = performance.now() - this._performanceStartTime;
    return addHrTimes(this.startTime, millisToHrTime(msDuration));
  }
  isRecording() {
    return this._ended === false;
  }
  recordException(exception, time) {
    const attributes = {};
    if (typeof exception === "string") attributes[ATTR_EXCEPTION_MESSAGE] = exception;
    else if (exception) {
      if (exception.code) attributes[ATTR_EXCEPTION_TYPE] = exception.code.toString();
      else if (exception.name) attributes[ATTR_EXCEPTION_TYPE] = exception.name;
      if (exception.message) attributes[ATTR_EXCEPTION_MESSAGE] = exception.message;
      if (exception.stack) attributes[ATTR_EXCEPTION_STACKTRACE] = exception.stack;
    }
    if (attributes[ATTR_EXCEPTION_TYPE] || attributes[ATTR_EXCEPTION_MESSAGE]) this.addEvent(ExceptionEventName, attributes, time);
    else diag.warn(`Failed to record an exception ${exception}`);
  }
  get duration() {
    return this._duration;
  }
  get ended() {
    return this._ended;
  }
  get droppedAttributesCount() {
    return this._droppedAttributesCount;
  }
  get droppedEventsCount() {
    return this._droppedEventsCount;
  }
  get droppedLinksCount() {
    return this._droppedLinksCount;
  }
  _isSpanEnded() {
    if (this._ended) {
      const error = /* @__PURE__ */ new Error(`Operation attempted on ended Span {traceId: ${this._spanContext.traceId}, spanId: ${this._spanContext.spanId}}`);
      diag.warn(`Cannot execute the operation on ended Span {traceId: ${this._spanContext.traceId}, spanId: ${this._spanContext.spanId}}`, error);
    }
    return this._ended;
  }
  [inspectCustom](depth, options, inspect2) {
    const payload = {
      name: this.name,
      kind: this.kind,
      spanContext: this._spanContext,
      parentSpanContext: this.parentSpanContext,
      status: this.status,
      startTime: this.startTime,
      endTime: this.endTime,
      duration: this._duration,
      ended: this._ended,
      attributes: this.attributes,
      events: this.events,
      links: this.links,
      droppedAttributesCount: this._droppedAttributesCount,
      droppedEventsCount: this._droppedEventsCount,
      droppedLinksCount: this._droppedLinksCount,
      instrumentationScope: this.instrumentationScope,
      resource: { attributes: settledResourceAttributes(this.resource) }
    };
    return formatInspect("SpanImpl", payload, depth, options, inspect2);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/semconv.mjs
var ATTR_OTEL_COMPONENT_NAME4 = "otel.component.name";
var ATTR_OTEL_COMPONENT_TYPE4 = "otel.component.type";
var ATTR_OTEL_SPAN_PARENT_ORIGIN = "otel.span.parent.origin";
var ATTR_OTEL_SPAN_SAMPLING_RESULT = "otel.span.sampling_result";
var METRIC_OTEL_SDK_PROCESSOR_SPAN_PROCESSED = "otel.sdk.processor.span.processed";
var METRIC_OTEL_SDK_PROCESSOR_SPAN_QUEUE_CAPACITY = "otel.sdk.processor.span.queue.capacity";
var METRIC_OTEL_SDK_PROCESSOR_SPAN_QUEUE_SIZE = "otel.sdk.processor.span.queue.size";
var METRIC_OTEL_SDK_SPAN_LIVE = "otel.sdk.span.live";
var METRIC_OTEL_SDK_SPAN_STARTED = "otel.sdk.span.started";
var OTEL_COMPONENT_TYPE_VALUE_BATCHING_SPAN_PROCESSOR = "batching_span_processor";
var OTEL_COMPONENT_TYPE_VALUE_SIMPLE_SPAN_PROCESSOR = "simple_span_processor";

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/TracerMetrics.mjs
var TracerMetrics = class {
  startedSpans;
  liveSpans;
  constructor(meter) {
    this.startedSpans = meter.createCounter(METRIC_OTEL_SDK_SPAN_STARTED, {
      unit: "{span}",
      description: "The number of created spans."
    });
    this.liveSpans = meter.createUpDownCounter(METRIC_OTEL_SDK_SPAN_LIVE, {
      unit: "{span}",
      description: "The number of currently live spans."
    });
  }
  startSpan(parentSpanCtx, samplingDecision) {
    const samplingDecisionStr = samplingDecisionToString(samplingDecision);
    this.startedSpans.add(1, {
      [ATTR_OTEL_SPAN_PARENT_ORIGIN]: parentOrigin(parentSpanCtx),
      [ATTR_OTEL_SPAN_SAMPLING_RESULT]: samplingDecisionStr
    });
    if (samplingDecision === 0) return () => {
    };
    const liveSpanAttributes = { [ATTR_OTEL_SPAN_SAMPLING_RESULT]: samplingDecisionStr };
    this.liveSpans.add(1, liveSpanAttributes);
    return () => {
      this.liveSpans.add(-1, liveSpanAttributes);
    };
  }
};
function parentOrigin(parentSpanContext) {
  if (!parentSpanContext) return "none";
  if (parentSpanContext.isRemote) return "remote";
  return "local";
}
function samplingDecisionToString(decision) {
  switch (decision) {
    case 2:
      return "RECORD_AND_SAMPLE";
    case 1:
      return "RECORD_ONLY";
    case 0:
      return "DROP";
  }
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/version.mjs
var VERSION6 = "3.1.1";

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/Tracer.mjs
var NO_ATTR_LIMITS = {
  attributeCountLimit: Infinity,
  attributeValueLengthLimit: Infinity
};
var Tracer$1 = class {
  _sampler;
  _spanLimits;
  _idGenerator;
  instrumentationScope;
  _resource;
  _spanProcessor;
  _tracerMetrics;
  /**
  * Constructs a new Tracer instance.
  */
  constructor(instrumentationScope, options) {
    this.instrumentationScope = instrumentationScope;
    this._sampler = options.sampler;
    this._spanLimits = options.spanLimits;
    this._resource = options.resource;
    this._idGenerator = options.idGenerator;
    this._spanProcessor = options.spanProcessor;
    const meter = options.meterProvider.getMeter("@opentelemetry/sdk-trace", VERSION6);
    this._tracerMetrics = new TracerMetrics(meter);
  }
  /**
  * Starts a new Span or returns the default NoopSpan based on the sampling
  * decision.
  */
  startSpan(name, options = {}, context2 = context.active()) {
    if (options.root) context2 = trace.deleteSpan(context2);
    const parentSpan = trace.getSpan(context2);
    if (isTracingSuppressed(context2)) {
      diag.debug("Instrumentation suppressed, returning Noop Span");
      return trace.wrapSpanContext(INVALID_SPAN_CONTEXT);
    }
    const parentSpanContext = parentSpan?.spanContext();
    const spanId = this._idGenerator.generateSpanId();
    let validParentSpanContext;
    let traceId;
    let traceState;
    if (!parentSpanContext || !trace.isSpanContextValid(parentSpanContext)) traceId = this._idGenerator.generateTraceId();
    else {
      traceId = parentSpanContext.traceId;
      traceState = parentSpanContext.traceState;
      validParentSpanContext = parentSpanContext;
    }
    const spanKind = options.kind ?? SpanKind.INTERNAL;
    const links = (options.links ?? []).map((link) => {
      return {
        context: link.context,
        ...cleanAttributes(link.attributes, {
          attributeCountLimit: this._spanLimits.attributePerLinkCountLimit,
          attributeValueLengthLimit: this._spanLimits.attributeValueLengthLimit
        })
      };
    });
    const attrsData1 = cleanAttributes(options.attributes, NO_ATTR_LIMITS);
    const attributes = attrsData1.attributes ?? {};
    const samplingResult = this._sampler.shouldSample(context2, traceId, name, spanKind, attributes, links);
    const recordEndMetrics = this._tracerMetrics.startSpan(parentSpanContext, samplingResult.decision);
    traceState = samplingResult.traceState ?? traceState;
    const traceFlags = samplingResult.decision === SamplingDecision.RECORD_AND_SAMPLED ? TraceFlags.SAMPLED : TraceFlags.NONE;
    const spanContext = {
      traceId,
      spanId,
      traceFlags,
      traceState
    };
    if (samplingResult.decision === SamplingDecision.NOT_RECORD) {
      diag.debug("Recording is off, propagating context in a non-recording span");
      return trace.wrapSpanContext(spanContext);
    }
    const attrsData2 = cleanAttributes(Object.assign(attributes, samplingResult.attributes), this._spanLimits);
    return new SpanImpl({
      resource: this._resource,
      scope: this.instrumentationScope,
      context: context2,
      spanContext,
      name,
      kind: spanKind,
      links,
      parentSpanContext: validParentSpanContext,
      attributes: attrsData2.attributes,
      droppedAttributesCount: (attrsData1.droppedAttributesCount ?? 0) + (attrsData2.droppedAttributesCount ?? 0),
      startTime: options.startTime,
      spanProcessor: this._spanProcessor,
      spanLimits: this._spanLimits,
      recordEndMetrics
    });
  }
  startActiveSpan(name, arg2, arg3, arg4) {
    let opts;
    let ctx;
    let fn;
    if (arguments.length < 2) return;
    else if (arguments.length === 2) fn = arg2;
    else if (arguments.length === 3) {
      opts = arg2;
      fn = arg3;
    } else {
      opts = arg2;
      ctx = arg3;
      fn = arg4;
    }
    const parentContext = ctx ?? context.active();
    const span = this.startSpan(name, opts, parentContext);
    const contextWithSpanSet = trace.setSpan(parentContext, span);
    return context.with(contextWithSpanSet, fn, void 0, span);
  }
  [inspectCustom](depth, options, inspect2) {
    const payload = {
      instrumentationScope: this.instrumentationScope,
      resource: { attributes: settledResourceAttributes(this._resource) },
      spanLimits: this._spanLimits
    };
    return formatInspect("Tracer", payload, depth, options, inspect2);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/MultiSpanProcessor.mjs
var MultiSpanProcessor = class {
  _spanProcessors;
  constructor(spanProcessors) {
    this._spanProcessors = spanProcessors;
  }
  forceFlush() {
    const promises = [];
    for (const spanProcessor of this._spanProcessors) promises.push(spanProcessor.forceFlush());
    return new Promise((resolve3) => {
      Promise.all(promises).then(() => {
        resolve3();
      }).catch((error) => {
        globalErrorHandler(error || /* @__PURE__ */ new Error("MultiSpanProcessor: forceFlush failed"));
        resolve3();
      });
    });
  }
  onStart(span, context2) {
    for (const spanProcessor of this._spanProcessors) spanProcessor.onStart(span, context2);
  }
  onEnding(span) {
    for (const spanProcessor of this._spanProcessors) if (spanProcessor.onEnding) spanProcessor.onEnding(span);
  }
  onEnd(span) {
    for (const spanProcessor of this._spanProcessors) spanProcessor.onEnd(span);
  }
  shutdown() {
    const promises = [];
    for (const spanProcessor of this._spanProcessors) promises.push(spanProcessor.shutdown());
    return new Promise((resolve3, reject) => {
      Promise.all(promises).then(() => {
        resolve3();
      }, reject);
    });
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/export/SpanProcessorMetrics.mjs
var componentCounter4 = /* @__PURE__ */ new Map();
var SpanProcessorMetrics = class {
  processedSpans;
  queueSize;
  queueSizeCallback;
  standardAttrs;
  droppedAttrs;
  constructor(componentType, meter, queueConfig) {
    const counter = componentCounter4.get(componentType) ?? 0;
    componentCounter4.set(componentType, counter + 1);
    this.standardAttrs = {
      [ATTR_OTEL_COMPONENT_TYPE4]: componentType,
      [ATTR_OTEL_COMPONENT_NAME4]: `${componentType}/${counter}`
    };
    this.droppedAttrs = {
      ...this.standardAttrs,
      [ATTR_ERROR_TYPE]: "queue_full"
    };
    this.processedSpans = meter.createCounter(METRIC_OTEL_SDK_PROCESSOR_SPAN_PROCESSED, {
      unit: "{span}",
      description: "The number of spans for which the processing has finished, either successful or failed."
    });
    if (queueConfig) {
      const { capacity, getQueueSize } = queueConfig;
      meter.createUpDownCounter(METRIC_OTEL_SDK_PROCESSOR_SPAN_QUEUE_CAPACITY, {
        unit: "{span}",
        description: "The maximum number of spans the queue of a given instance of an SDK span processor can hold."
      }).add(capacity, this.standardAttrs);
      this.queueSize = meter.createObservableUpDownCounter(METRIC_OTEL_SDK_PROCESSOR_SPAN_QUEUE_SIZE, {
        unit: "{span}",
        description: "The number of spans in the queue of a given instance of an SDK span processor."
      });
      this.queueSizeCallback = (result) => result.observe(getQueueSize(), this.standardAttrs);
      this.queueSize.addCallback(this.queueSizeCallback);
    }
  }
  dropSpans(count) {
    this.processedSpans.add(count, this.droppedAttrs);
  }
  finishSpans(count, error) {
    if (!error) {
      this.processedSpans.add(count, this.standardAttrs);
      return;
    }
    const attrs = {
      ...this.standardAttrs,
      [ATTR_ERROR_TYPE]: error.name
    };
    this.processedSpans.add(count, attrs);
  }
  shutdown() {
    if (this.queueSize && this.queueSizeCallback) this.queueSize.removeCallback(this.queueSizeCallback);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/export/BatchSpanProcessorBase.mjs
var BatchSpanProcessorBase = class {
  _maxExportBatchSize;
  _maxQueueSize;
  _scheduledDelayMillis;
  _exportTimeoutMillis;
  _exporter;
  _metrics;
  _isExporting = false;
  _finishedSpans = [];
  _timer;
  _shutdownOnce;
  _droppedSpansCount = 0;
  constructor(options) {
    this._exporter = options.exporter;
    this._maxExportBatchSize = options.maxExportBatchSize ?? 512;
    this._maxQueueSize = options.maxQueueSize ?? 2048;
    this._scheduledDelayMillis = options.scheduledDelayMillis ?? 5e3;
    this._exportTimeoutMillis = options.exportTimeoutMillis ?? 3e4;
    this._shutdownOnce = new BindOnceFuture(this._shutdown, this);
    if (this._maxExportBatchSize > this._maxQueueSize) {
      diag.warn("BatchSpanProcessor: maxExportBatchSize must be smaller or equal to maxQueueSize, setting maxExportBatchSize to match maxQueueSize");
      this._maxExportBatchSize = this._maxQueueSize;
    }
    const meter = options.selfObsMeterProvider ? options.selfObsMeterProvider.getMeter("@opentelemetry/sdk-trace") : createNoopMeter();
    this._metrics = new SpanProcessorMetrics(OTEL_COMPONENT_TYPE_VALUE_BATCHING_SPAN_PROCESSOR, meter, {
      capacity: this._maxQueueSize,
      getQueueSize: () => this._finishedSpans.length
    });
  }
  forceFlush() {
    if (this._shutdownOnce.isCalled) return this._shutdownOnce.promise;
    return this._flushAll();
  }
  onStart(_span, _parentContext) {
  }
  onEnd(span) {
    if (this._shutdownOnce.isCalled) return;
    if ((span.spanContext().traceFlags & TraceFlags.SAMPLED) === 0) return;
    this._addToBuffer(span);
  }
  shutdown() {
    return this._shutdownOnce.call();
  }
  _shutdown() {
    return Promise.resolve().then(() => {
      return this.onShutdown();
    }).then(() => {
      return this._flushAll();
    }).then(() => {
      this._metrics.shutdown();
      return this._exporter.shutdown();
    });
  }
  /** Add a span in the buffer. */
  _addToBuffer(span) {
    if (this._finishedSpans.length >= this._maxQueueSize) {
      if (this._droppedSpansCount === 0) diag.debug("maxQueueSize reached, dropping spans");
      this._droppedSpansCount++;
      this._metrics.dropSpans(1);
      return;
    }
    if (this._droppedSpansCount > 0) {
      diag.warn(`Dropped ${this._droppedSpansCount} spans because maxQueueSize reached`);
      this._droppedSpansCount = 0;
    }
    this._finishedSpans.push(span);
    this._maybeStartTimer();
  }
  /**
  * Send all spans to the exporter respecting the batch size limit
  * This function is used only on forceFlush or shutdown,
  * for all other cases _flush should be used
  * */
  _flushAll() {
    return new Promise((resolve3, reject) => {
      const promises = [];
      const count = Math.ceil(this._finishedSpans.length / this._maxExportBatchSize);
      for (let i = 0, j = count; i < j; i++) promises.push(this._flushOneBatch());
      Promise.all(promises).then(() => {
        resolve3();
      }).catch(reject);
    });
  }
  _flushOneBatch() {
    this._clearTimer();
    if (this._finishedSpans.length === 0) return Promise.resolve();
    return new Promise((resolve3, reject) => {
      const timer = setTimeout(() => {
        reject(/* @__PURE__ */ new Error("Timeout"));
      }, this._exportTimeoutMillis);
      context.with(suppressTracing(context.active()), () => {
        let spans;
        if (this._finishedSpans.length <= this._maxExportBatchSize) {
          spans = this._finishedSpans;
          this._finishedSpans = [];
        } else spans = this._finishedSpans.splice(0, this._maxExportBatchSize);
        const doExport = () => this._exporter.export(spans, (result) => {
          clearTimeout(timer);
          this._metrics.finishSpans(spans.length, result.error);
          if (result.code === ExportResultCode.SUCCESS) resolve3();
          else reject(result.error ?? /* @__PURE__ */ new Error("BatchSpanProcessor: span export failed"));
        });
        let pendingResources = null;
        for (let i = 0, len = spans.length; i < len; i++) {
          const resource = spans[i].resource;
          if (resource.asyncAttributesPending && resource.waitForAsyncAttributes) {
            pendingResources ??= /* @__PURE__ */ new Set();
            pendingResources.add(resource);
          }
        }
        if (pendingResources === null) doExport();
        else Promise.all(Array.from(pendingResources, (resource) => resource.waitForAsyncAttributes?.())).then(doExport, (err) => {
          globalErrorHandler(err);
          reject(err);
        });
      });
    });
  }
  _maybeStartTimer() {
    if (this._isExporting) return;
    const flush = () => {
      this._isExporting = true;
      this._flushOneBatch().finally(() => {
        this._isExporting = false;
        if (this._finishedSpans.length > 0) {
          this._clearTimer();
          this._maybeStartTimer();
        }
      }).catch((e) => {
        this._isExporting = false;
        globalErrorHandler(e);
      });
    };
    if (this._finishedSpans.length >= this._maxExportBatchSize) return flush();
    if (this._timer !== void 0) return;
    this._timer = setTimeout(() => flush(), this._scheduledDelayMillis);
    unrefTimer3(this._timer);
  }
  _clearTimer() {
    if (this._timer !== void 0) {
      clearTimeout(this._timer);
      this._timer = void 0;
    }
  }
};
function unrefTimer3(timer) {
  const handle = timer;
  if (typeof handle !== "number") handle.unref?.();
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/platform/node/export/BatchSpanProcessor.mjs
var BatchSpanProcessor = class extends BatchSpanProcessorBase {
  onShutdown() {
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/platform/node/RandomIdGenerator.mjs
var SPAN_ID_BYTES = 8;
var TRACE_ID_BYTES = 16;
var RandomIdGenerator = class {
  /**
  * Returns a random 16-byte trace ID formatted/encoded as a 32 lowercase hex
  * characters corresponding to 128 bits.
  */
  generateTraceId() {
    return generateId(TRACE_ID_BYTES);
  }
  /**
  * Returns a random 8-byte span ID formatted/encoded as a 16 lowercase hex
  * characters corresponding to 64 bits.
  */
  generateSpanId() {
    return generateId(SPAN_ID_BYTES);
  }
};
var SHARED_BUFFER = Buffer.allocUnsafe(TRACE_ID_BYTES);
function generateId(bytes) {
  for (let i = 0; i < bytes / 4; i++) SHARED_BUFFER.writeUInt32BE(Math.random() * 2 ** 32 >>> 0, i * 4);
  for (let i = 0; i < bytes; i++) if (SHARED_BUFFER[i] > 0) break;
  else if (i === bytes - 1) SHARED_BUFFER[bytes - 1] = 1;
  return SHARED_BUFFER.toString("hex", 0, bytes);
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/TracerProvider.mjs
var TracerProvider$1 = class {
  _resource;
  _activeSpanProcessor;
  _tracerOptions;
  _tracers = /* @__PURE__ */ new Map();
  constructor(options = {}) {
    this._resource = options.resource ?? defaultResource();
    const spanProcessors = options.spanProcessors ?? [];
    this._activeSpanProcessor = new MultiSpanProcessor(spanProcessors);
    this._tracerOptions = {
      resource: this._resource,
      sampler: options.sampler ?? new ParentBasedSampler({ root: new AlwaysOnSampler() }),
      spanLimits: {
        attributeCountLimit: options.spanLimits?.attributeCountLimit ?? 128,
        attributeValueLengthLimit: options.spanLimits?.attributeValueLengthLimit ?? Infinity,
        eventCountLimit: options.spanLimits?.eventCountLimit ?? 128,
        linkCountLimit: options.spanLimits?.linkCountLimit ?? 128,
        attributePerEventCountLimit: options.spanLimits?.attributePerEventCountLimit ?? 128,
        attributePerLinkCountLimit: options.spanLimits?.attributePerLinkCountLimit ?? 128
      },
      idGenerator: options.idGenerator || new RandomIdGenerator(),
      spanProcessor: this._activeSpanProcessor,
      meterProvider: options.meterProvider ?? { getMeter() {
        return createNoopMeter();
      } }
    };
  }
  getTracer(name, version, options) {
    const key = `${name}@${version || ""}:${options?.schemaUrl || ""}`;
    if (!this._tracers.has(key)) this._tracers.set(key, new Tracer$1({
      name,
      version,
      schemaUrl: options?.schemaUrl
    }, this._tracerOptions));
    return this._tracers.get(key);
  }
  forceFlush(options) {
    const timeout = options?.timeoutMillis ?? 3e4;
    const promises = this._activeSpanProcessor["_spanProcessors"].map((spanProcessor) => {
      return new Promise((resolve3) => {
        let state;
        const timeoutInterval = setTimeout(() => {
          resolve3(/* @__PURE__ */ new Error(`Span processor did not completed within timeout period of ${timeout} ms`));
          state = 1;
        }, timeout);
        spanProcessor.forceFlush().then(() => {
          clearTimeout(timeoutInterval);
          if (state !== 1) {
            state = 0;
            resolve3(state);
          }
        }).catch((error) => {
          clearTimeout(timeoutInterval);
          state = 2;
          resolve3(error);
        });
      });
    });
    return new Promise((resolve3, reject) => {
      Promise.all(promises).then((results) => {
        const errors = results.filter((result) => result !== 0);
        if (errors.length > 0) reject(errors);
        else resolve3();
      }).catch((error) => reject([error]));
    });
  }
  shutdown() {
    return this._activeSpanProcessor.shutdown();
  }
  [inspectCustom](depth, options, inspect2) {
    const processors = this._activeSpanProcessor["_spanProcessors"];
    const payload = {
      resource: { attributes: settledResourceAttributes(this._resource) },
      tracers: Array.from(this._tracers.keys()),
      spanProcessors: processors.map((p) => p.constructor?.name ?? "SpanProcessor")
    };
    return formatInspect("TracerProvider", payload, depth, options, inspect2);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/export/ConsoleSpanExporter.mjs
var ConsoleSpanExporter = class {
  /**
  * Export spans.
  * @param spans
  * @param resultCallback
  */
  export(spans, resultCallback) {
    return this._sendSpans(spans, resultCallback);
  }
  /**
  * Shutdown the exporter.
  */
  shutdown() {
    this._sendSpans([]);
    return this.forceFlush();
  }
  /**
  * Exports any pending spans in exporter
  */
  forceFlush() {
    return Promise.resolve();
  }
  /**
  * converts span info into more readable format
  * @param span
  */
  _exportInfo(span) {
    return {
      resource: { attributes: span.resource.attributes },
      instrumentationScope: span.instrumentationScope,
      traceId: span.spanContext().traceId,
      parentSpanContext: span.parentSpanContext,
      traceState: span.spanContext().traceState?.serialize(),
      name: span.name,
      id: span.spanContext().spanId,
      kind: span.kind,
      timestamp: hrTimeToMicroseconds(span.startTime),
      duration: hrTimeToMicroseconds(span.duration),
      attributes: span.attributes,
      status: span.status,
      events: span.events,
      links: span.links
    };
  }
  /**
  * Showing spans in console
  * @param spans
  * @param done
  */
  _sendSpans(spans, done) {
    for (const span of spans) console.dir(this._exportInfo(span), { depth: 3 });
    if (done) return done({ code: ExportResultCode.SUCCESS });
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/export/SimpleSpanProcessor.mjs
var SimpleSpanProcessor = class {
  _exporter;
  _metrics;
  _shutdownOnce;
  _pendingExports;
  constructor(options) {
    this._exporter = options.exporter;
    this._shutdownOnce = new BindOnceFuture(this._shutdown, this);
    this._pendingExports = /* @__PURE__ */ new Set();
    const meter = options.selfObsMeterProvider ? options.selfObsMeterProvider.getMeter("@opentelemetry/sdk-trace") : createNoopMeter();
    this._metrics = new SpanProcessorMetrics(OTEL_COMPONENT_TYPE_VALUE_SIMPLE_SPAN_PROCESSOR, meter);
  }
  async forceFlush() {
    let pendingExportError;
    let pendingExportRejected = false;
    try {
      await Promise.all(Array.from(this._pendingExports));
    } catch (err) {
      pendingExportError = err;
      pendingExportRejected = true;
    }
    if (this._exporter.forceFlush) await this._exporter.forceFlush();
    if (pendingExportRejected) throw pendingExportError;
  }
  onStart(_span, _parentContext) {
  }
  onEnd(span) {
    if (this._shutdownOnce.isCalled) return;
    if ((span.spanContext().traceFlags & TraceFlags.SAMPLED) === 0) return;
    const pendingExport = this._doExport(span);
    this._pendingExports.add(pendingExport);
    pendingExport.then(() => {
      this._pendingExports.delete(pendingExport);
    }, (err) => {
      globalErrorHandler(err);
      this._pendingExports.delete(pendingExport);
    });
  }
  async _doExport(span) {
    if (span.resource.asyncAttributesPending) await span.resource.waitForAsyncAttributes?.();
    const result = await internal._export(this._exporter, [span]);
    this._metrics.finishSpans(1, result.error);
    if (result.code !== ExportResultCode.SUCCESS) throw result.error ?? /* @__PURE__ */ new Error(`SimpleSpanProcessor: span export failed (status ${result})`);
  }
  shutdown() {
    return this._shutdownOnce.call();
  }
  _shutdown() {
    this._metrics.shutdown();
    return this._exporter.shutdown();
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-trace@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/sdk-trace/dist/sampler/TraceIdRatioBasedSampler.mjs
var TraceIdRatioBasedSampler = class {
  _ratio;
  _upperBound;
  constructor(ratio = 0) {
    this._ratio = this._normalize(ratio);
    this._upperBound = this._ratio === 1 ? 4294967296 : Math.floor(this._ratio * 4294967295);
  }
  shouldSample(context2, traceId) {
    return { decision: isValidTraceId(traceId) && this._accumulate(traceId) < this._upperBound ? 2 : 0 };
  }
  toString() {
    return `TraceIdRatioBased{${this._ratio}}`;
  }
  _normalize(ratio) {
    if (typeof ratio !== "number" || isNaN(ratio)) return 0;
    return ratio >= 1 ? 1 : ratio <= 0 ? 0 : ratio;
  }
  _accumulate(traceId) {
    let accumulation = 0;
    for (let i = 0; i < 32; i += 8) {
      let part = 0;
      for (let j = 0; j < 8; j++) {
        const c = traceId.charCodeAt(i + j);
        const v = c < 58 ? c - 48 : c < 71 ? c - 55 : c - 87;
        part = part << 4 | v;
      }
      accumulation = (accumulation ^ part) >>> 0;
    }
    return accumulation;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-trace-otlp-proto@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-trace-otlp-proto/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_SPAN_EXPORTER2 = "otlp_http_span_exporter";

// ../../node_modules/.pnpm/@opentelemetry+exporter-trace-otlp-proto@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-trace-otlp-proto/dist/platform/node/OTLPTraceExporter.mjs
var OTLPTraceExporter2 = class extends OTLPExporterBase {
  constructor(config = {}) {
    super(createOtlpHttpExportDelegate(convertLegacyHttpOptions(config, "TRACES", "v1/traces", { "Content-Type": "application/x-protobuf" }), ProtobufTraceSerializer, OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_SPAN_EXPORTER2, TraceExporterMetricsHelper, config.selfObsMeterProvider));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-trace-otlp-grpc@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-trace-otlp-grpc/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_OTLP_GRPC_SPAN_EXPORTER = "otlp_grpc_span_exporter";

// ../../node_modules/.pnpm/@opentelemetry+otlp-grpc-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-grpc-exporter-base/dist/_virtual/_rolldown/runtime.mjs
import { createRequire } from "node:module";
var __require = /* @__PURE__ */ (() => createRequire(import.meta.url))();

// ../../node_modules/.pnpm/@opentelemetry+otlp-grpc-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-grpc-exporter-base/dist/create-service-client-constructor.mjs
async function createServiceClientConstructor(path3, name) {
  const serviceDefinition = { export: {
    path: path3,
    requestStream: false,
    responseStream: false,
    requestSerialize: (arg) => {
      return arg;
    },
    requestDeserialize: (arg) => {
      return arg;
    },
    responseSerialize: (arg) => {
      return arg;
    },
    responseDeserialize: (arg) => {
      return arg;
    }
  } };
  const { makeGenericClientConstructor } = await import("./src-LUYZYODA.mjs");
  return makeGenericClientConstructor(serviceDefinition, name);
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-grpc-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-grpc-exporter-base/dist/version.mjs
var VERSION7 = "0.301.2";

// ../../node_modules/.pnpm/@opentelemetry+otlp-grpc-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-grpc-exporter-base/dist/grpc-exporter-transport.mjs
var DEFAULT_USER_AGENT2 = `OTel-OTLP-Exporter-JavaScript/${VERSION7}`;
function createUserAgent(userAgent) {
  if (userAgent) return `${userAgent} ${DEFAULT_USER_AGENT2}`;
  return DEFAULT_USER_AGENT2;
}
var GRPC_COMPRESSION_NONE = 0;
var GRPC_COMPRESSION_GZIP = 2;
var GRPC_DEADLINE_EXCEEDED = 4;
var MAX_DEADLINE_EXCEEDED_COUNT = 5;
function toGrpcCompression(compression) {
  return compression === "gzip" ? GRPC_COMPRESSION_GZIP : GRPC_COMPRESSION_NONE;
}
function createInsecureCredentials() {
  const { credentials } = __require("@grpc/grpc-js");
  return credentials.createInsecure();
}
function createSslCredentials(rootCert, privateKey, certChain) {
  const { credentials } = __require("@grpc/grpc-js");
  return credentials.createSsl(rootCert, privateKey, certChain);
}
function createEmptyMetadata() {
  const { Metadata } = __require("@grpc/grpc-js");
  return new Metadata();
}
var GrpcExporterTransport = class {
  _client;
  _metadata;
  _parameters;
  _deadlineExceededCount;
  constructor(parameters) {
    this._parameters = parameters;
    this._deadlineExceededCount = 0;
  }
  shutdown() {
    this._client?.close();
  }
  async send(data, timeoutMillis) {
    const buffer = Buffer.from(data);
    if (this._client == null) {
      try {
        this._metadata = this._parameters.metadata();
      } catch (error) {
        return {
          status: "failure",
          error
        };
      }
      const clientConstructor = await createServiceClientConstructor(this._parameters.grpcPath, this._parameters.grpcName);
      if (this._client == null) try {
        this._client = new clientConstructor(this._parameters.address, this._parameters.credentials(), {
          "grpc.default_compression_algorithm": toGrpcCompression(this._parameters.compression),
          "grpc.primary_user_agent": createUserAgent(this._parameters.userAgent)
        });
        this._deadlineExceededCount = 0;
      } catch (error) {
        return {
          status: "failure",
          error
        };
      }
    }
    return new Promise((resolve3) => {
      const deadline = Date.now() + timeoutMillis;
      if (this._metadata == null) return resolve3({
        error: /* @__PURE__ */ new Error("metadata was null"),
        status: "failure"
      });
      this._client.export(buffer, this._metadata, { deadline }, (err, response) => {
        if (err) {
          resolve3({
            status: "failure",
            error: err
          });
          if (err.code === GRPC_DEADLINE_EXCEEDED) {
            this._deadlineExceededCount++;
            if (this._deadlineExceededCount > MAX_DEADLINE_EXCEEDED_COUNT) {
              this._client?.close();
              this._client = void 0;
            }
          }
        } else {
          resolve3({
            data: response,
            status: "success"
          });
          this._deadlineExceededCount = 0;
        }
      });
    });
  }
};
function createOtlpGrpcExporterTransport(options) {
  return new GrpcExporterTransport(options);
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-grpc-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-grpc-exporter-base/dist/configuration/otlp-grpc-configuration.mjs
import { URL as URL2 } from "url";
function validateAndNormalizeUrl(url) {
  url = url.trim();
  if (!url.match(/^([\w]{1,8}):\/\//)) url = `https://${url}`;
  const target = new URL2(url);
  if (target.protocol === "unix:") return url;
  if (target.pathname && target.pathname !== "/") diag.warn("URL path should not be set when using grpc, the path part of the URL will be ignored.");
  if (target.protocol !== "" && !target.protocol?.match(/^(http)s?:$/)) diag.warn("URL protocol should be http(s)://. Using http://.");
  return target.host;
}
function overrideMetadataEntriesIfNotPresent(metadata, additionalMetadata) {
  for (const [key, value] of Object.entries(additionalMetadata.getMap())) if (metadata.get(key).length < 1) metadata.set(key, value);
}
function mergeOtlpGrpcConfigurationWithDefaults(userProvidedConfiguration, fallbackConfiguration, defaultConfiguration) {
  const rawUrl = userProvidedConfiguration.url ?? fallbackConfiguration.url ?? defaultConfiguration.url;
  return {
    ...mergeOtlpSharedConfigurationWithDefaults(userProvidedConfiguration, fallbackConfiguration, defaultConfiguration),
    metadata: () => {
      const metadata = defaultConfiguration.metadata();
      overrideMetadataEntriesIfNotPresent(metadata, userProvidedConfiguration.metadata?.().clone() ?? createEmptyMetadata());
      overrideMetadataEntriesIfNotPresent(metadata, fallbackConfiguration.metadata?.() ?? createEmptyMetadata());
      return metadata;
    },
    url: validateAndNormalizeUrl(rawUrl),
    credentials: userProvidedConfiguration.credentials ?? fallbackConfiguration.credentials?.(rawUrl) ?? defaultConfiguration.credentials(rawUrl),
    userAgent: userProvidedConfiguration.userAgent
  };
}
function getOtlpGrpcDefaultConfiguration() {
  return {
    ...getSharedConfigurationDefaults(),
    metadata: () => createEmptyMetadata(),
    url: "http://localhost:4317",
    credentials: (url) => {
      if (url.startsWith("http://")) return () => createInsecureCredentials();
      else return () => createSslCredentials();
    }
  };
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-grpc-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-grpc-exporter-base/dist/configuration/otlp-grpc-env-configuration.mjs
import * as fs2 from "fs";
import * as path2 from "path";
function fallbackIfNullishOrBlank(signalSpecific, nonSignalSpecific) {
  if (signalSpecific != null && signalSpecific !== "") return signalSpecific;
  if (nonSignalSpecific != null && nonSignalSpecific !== "") return nonSignalSpecific;
}
function getMetadataFromEnv(signalIdentifier) {
  const signalSpecificRawHeaders = process.env[`OTEL_EXPORTER_OTLP_${signalIdentifier}_HEADERS`]?.trim();
  const nonSignalSpecificRawHeaders = process.env["OTEL_EXPORTER_OTLP_HEADERS"]?.trim();
  const signalSpecificHeaders = parseKeyPairsIntoRecord(signalSpecificRawHeaders);
  const nonSignalSpecificHeaders = parseKeyPairsIntoRecord(nonSignalSpecificRawHeaders);
  if (Object.keys(signalSpecificHeaders).length === 0 && Object.keys(nonSignalSpecificHeaders).length === 0) return;
  const mergeHeaders2 = Object.assign({}, nonSignalSpecificHeaders, signalSpecificHeaders);
  const metadata = createEmptyMetadata();
  for (const [key, value] of Object.entries(mergeHeaders2)) metadata.set(key, value);
  return metadata;
}
function getMetadataProviderFromEnv(signalIdentifier) {
  const metadata = getMetadataFromEnv(signalIdentifier);
  if (metadata == null) return;
  return () => metadata;
}
function getUrlFromEnv(signalIdentifier) {
  const specificEndpoint = process.env[`OTEL_EXPORTER_OTLP_${signalIdentifier}_ENDPOINT`]?.trim();
  const nonSpecificEndpoint = process.env["OTEL_EXPORTER_OTLP_ENDPOINT"]?.trim();
  return fallbackIfNullishOrBlank(specificEndpoint, nonSpecificEndpoint);
}
function getInsecureSettingFromEnv(signalIdentifier) {
  const signalSpecificInsecureValue = process.env[`OTEL_EXPORTER_OTLP_${signalIdentifier}_INSECURE`]?.toLowerCase().trim();
  const nonSignalSpecificInsecureValue = process.env["OTEL_EXPORTER_OTLP_INSECURE"]?.toLowerCase().trim();
  return fallbackIfNullishOrBlank(signalSpecificInsecureValue, nonSignalSpecificInsecureValue) === "true";
}
function readFileFromEnv2(signalSpecificEnvVar, nonSignalSpecificEnvVar, warningMessage) {
  const signalSpecificPath = process.env[signalSpecificEnvVar]?.trim();
  const nonSignalSpecificPath = process.env[nonSignalSpecificEnvVar]?.trim();
  const filePath = fallbackIfNullishOrBlank(signalSpecificPath, nonSignalSpecificPath);
  if (filePath != null) try {
    return fs2.readFileSync(path2.resolve(process.cwd(), filePath));
  } catch {
    diag.warn(warningMessage);
    return;
  }
  else return;
}
function getClientCertificateFromEnv2(signalIdentifier) {
  return readFileFromEnv2(`OTEL_EXPORTER_OTLP_${signalIdentifier}_CLIENT_CERTIFICATE`, "OTEL_EXPORTER_OTLP_CLIENT_CERTIFICATE", "Failed to read client certificate chain file");
}
function getClientKeyFromEnv2(signalIdentifier) {
  return readFileFromEnv2(`OTEL_EXPORTER_OTLP_${signalIdentifier}_CLIENT_KEY`, "OTEL_EXPORTER_OTLP_CLIENT_KEY", "Failed to read client certificate private key file");
}
function getRootCertificateFromEnv2(signalIdentifier) {
  return readFileFromEnv2(`OTEL_EXPORTER_OTLP_${signalIdentifier}_CERTIFICATE`, "OTEL_EXPORTER_OTLP_CERTIFICATE", "Failed to read root certificate file");
}
function getCredentialsFromEnvIgnoreInsecure(signalIdentifier) {
  const clientKey = getClientKeyFromEnv2(signalIdentifier);
  const clientCertificate = getClientCertificateFromEnv2(signalIdentifier);
  const rootCertificate = getRootCertificateFromEnv2(signalIdentifier);
  if (clientKey != null !== (clientCertificate != null)) {
    diag.warn("Client key and certificate must both be provided, but one was missing - attempting to create credentials from just the root certificate");
    return createSslCredentials(rootCertificate);
  }
  return createSslCredentials(rootCertificate, clientKey, clientCertificate);
}
function getCredentialsFromEnv(signalIdentifier) {
  if (getInsecureSettingFromEnv(signalIdentifier)) return createInsecureCredentials();
  return getCredentialsFromEnvIgnoreInsecure(signalIdentifier);
}
function getOtlpGrpcConfigurationFromEnv(signalIdentifier) {
  return {
    ...getSharedConfigurationFromEnvironment(signalIdentifier),
    metadata: getMetadataProviderFromEnv(signalIdentifier),
    url: getUrlFromEnv(signalIdentifier),
    credentials: (finalResolvedUrl) => {
      if (finalResolvedUrl.startsWith("http://")) return () => {
        return createInsecureCredentials();
      };
      else if (finalResolvedUrl.startsWith("https://")) return () => {
        return getCredentialsFromEnvIgnoreInsecure(signalIdentifier);
      };
      return () => {
        return getCredentialsFromEnv(signalIdentifier);
      };
    }
  };
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-grpc-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-grpc-exporter-base/dist/configuration/convert-legacy-otlp-grpc-options.mjs
function convertLegacyOtlpGrpcOptions(config, signalIdentifier) {
  const userProvidedCredentials = config.credentials;
  return mergeOtlpGrpcConfigurationWithDefaults({
    url: config.url,
    metadata: () => {
      return config.metadata ?? createEmptyMetadata();
    },
    compression: config.compression,
    timeoutMillis: config.timeoutMillis,
    concurrencyLimit: config.concurrencyLimit,
    credentials: userProvidedCredentials != null ? () => userProvidedCredentials : void 0,
    userAgent: config.userAgent
  }, getOtlpGrpcConfigurationFromEnv(signalIdentifier), getOtlpGrpcDefaultConfiguration());
}

// ../../node_modules/.pnpm/@opentelemetry+otlp-grpc-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-grpc-exporter-base/dist/semconv.mjs
var ATTR_RPC_RESPONSE_STATUS_CODE = "rpc.response.status_code";

// ../../node_modules/.pnpm/@opentelemetry+otlp-grpc-exporter-base@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/otlp-grpc-exporter-base/dist/otlp-grpc-export-delegate.mjs
function createOtlpGrpcExporterMetrics(metricsComponentType, exporterMetricsHelper, url, meterProvider) {
  return new ExporterMetrics({
    componentType: metricsComponentType,
    metricsHelper: exporterMetricsHelper,
    url,
    meterProvider,
    responseAttributesFromError: (error) => {
      if (!error) return { [ATTR_RPC_RESPONSE_STATUS_CODE]: "OK" };
      if (!isServiceError(error)) return {};
      const { status } = __require("@grpc/grpc-js");
      const statusName = status[error.code] ?? "UNKNOWN";
      return { [ATTR_RPC_RESPONSE_STATUS_CODE]: statusName };
    }
  });
}
function createOtlpGrpcExportDelegate(options, serializer, metricsComponentType, exporterMetricsHelper, meterProvider, grpcName, grpcPath) {
  return createOtlpNetworkExportDelegate(options, serializer, createOtlpGrpcExporterMetrics(metricsComponentType, exporterMetricsHelper, options.url, meterProvider), createOtlpGrpcExporterTransport({
    address: options.url,
    compression: options.compression,
    credentials: options.credentials,
    metadata: options.metadata,
    userAgent: options.userAgent,
    grpcName,
    grpcPath
  }));
}
function isServiceError(error) {
  return typeof error === "object" && error !== null && "code" in error && typeof error.code === "number";
}

// ../../node_modules/.pnpm/@opentelemetry+exporter-trace-otlp-grpc@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-trace-otlp-grpc/dist/OTLPTraceExporter.mjs
var OTLPTraceExporter3 = class extends OTLPExporterBase {
  constructor(config = {}) {
    super(createOtlpGrpcExportDelegate(convertLegacyOtlpGrpcOptions(config, "TRACES"), ProtobufTraceSerializer, OTEL_COMPONENT_TYPE_VALUE_OTLP_GRPC_SPAN_EXPORTER, TraceExporterMetricsHelper, config.selfObsMeterProvider, "TraceExportService", "/opentelemetry.proto.collector.trace.v1.TraceService/Export"));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-zipkin@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-zipkin/dist/transform.mjs
var ZIPKIN_SPAN_KIND_MAPPING = {
  [SpanKind.CLIENT]: "CLIENT",
  [SpanKind.SERVER]: "SERVER",
  [SpanKind.CONSUMER]: "CONSUMER",
  [SpanKind.PRODUCER]: "PRODUCER",
  [SpanKind.INTERNAL]: void 0
};
function toZipkinSpan(span, serviceName2, statusCodeTagName, statusErrorTagName) {
  return {
    traceId: span.spanContext().traceId,
    parentId: span.parentSpanContext?.spanId,
    name: span.name,
    id: span.spanContext().spanId,
    kind: ZIPKIN_SPAN_KIND_MAPPING[span.kind],
    timestamp: hrTimeToMicroseconds(span.startTime),
    duration: Math.round(hrTimeToMicroseconds(span.duration)),
    localEndpoint: { serviceName: serviceName2 },
    tags: _toZipkinTags(span, statusCodeTagName, statusErrorTagName),
    annotations: span.events.length ? _toZipkinAnnotations(span.events) : void 0
  };
}
function _toZipkinTags({ attributes, resource, status, droppedAttributesCount, droppedEventsCount, droppedLinksCount }, statusCodeTagName, statusErrorTagName) {
  const tags = {};
  for (const key of Object.keys(attributes)) tags[key] = String(attributes[key]);
  if (status.code !== SpanStatusCode.UNSET) tags[statusCodeTagName] = String(SpanStatusCode[status.code]);
  if (status.code === SpanStatusCode.ERROR && status.message) tags[statusErrorTagName] = status.message;
  if (droppedAttributesCount) tags["otel.dropped_attributes_count"] = String(droppedAttributesCount);
  if (droppedEventsCount) tags["otel.dropped_events_count"] = String(droppedEventsCount);
  if (droppedLinksCount) tags["otel.dropped_links_count"] = String(droppedLinksCount);
  Object.keys(resource.attributes).forEach((name) => tags[name] = String(resource.attributes[name]));
  return tags;
}
function _toZipkinAnnotations(events) {
  return events.map((event) => ({
    timestamp: Math.round(hrTimeToMicroseconds(event.time)),
    value: event.name
  }));
}

// ../../node_modules/.pnpm/@opentelemetry+exporter-zipkin@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-zipkin/dist/utils.mjs
function prepareGetHeaders(getExportRequestHeaders) {
  return function() {
    return getExportRequestHeaders();
  };
}

// ../../node_modules/.pnpm/@opentelemetry+exporter-zipkin@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-zipkin/dist/platform/node/util.mjs
import * as http from "http";
import * as https from "https";
function prepareSend(urlStr, headers) {
  const url = new URL(urlStr);
  const reqOpts = Object.assign({
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers
    }
  });
  return function send(zipkinSpans, done) {
    if (zipkinSpans.length === 0) {
      diag.debug("Zipkin send with empty spans");
      return done({ code: ExportResultCode.SUCCESS });
    }
    const { request } = url.protocol === "http:" ? http : https;
    const req = request(url, reqOpts, (res) => {
      let rawData = "";
      res.on("data", (chunk) => {
        rawData += chunk;
      });
      res.on("end", () => {
        const statusCode = res.statusCode || 0;
        diag.debug(`Zipkin response status code: ${statusCode}, body: ${rawData}`);
        if (statusCode < 400) return done({ code: ExportResultCode.SUCCESS });
        else return done({
          code: ExportResultCode.FAILED,
          error: /* @__PURE__ */ new Error(`Got unexpected status code from zipkin: ${statusCode}`)
        });
      });
    });
    req.on("error", (error) => {
      return done({
        code: ExportResultCode.FAILED,
        error
      });
    });
    const payload = JSON.stringify(zipkinSpans);
    diag.debug(`Zipkin request payload: ${payload}`);
    req.write(payload, "utf8");
    req.end();
  };
}

// ../../node_modules/.pnpm/@opentelemetry+exporter-zipkin@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-zipkin/dist/zipkin.mjs
var ZipkinExporter = class {
  DEFAULT_SERVICE_NAME = "OpenTelemetry Service";
  _statusCodeTagName;
  _statusDescriptionTagName;
  _urlStr;
  _send;
  _getHeaders;
  _serviceName;
  _isShutdown;
  _sendingPromises = [];
  constructor(config = {}) {
    this._urlStr = config.url || (getStringFromEnv("OTEL_EXPORTER_ZIPKIN_ENDPOINT") ?? "http://localhost:9411/api/v2/spans");
    this._send = prepareSend(this._urlStr, config.headers);
    this._serviceName = config.serviceName;
    this._statusCodeTagName = config.statusCodeTagName || "otel.status_code";
    this._statusDescriptionTagName = config.statusDescriptionTagName || "error";
    this._isShutdown = false;
    if (typeof config.getExportRequestHeaders === "function") this._getHeaders = prepareGetHeaders(config.getExportRequestHeaders);
    else this._beforeSend = function() {
    };
  }
  /**
  * Export spans.
  */
  export(spans, resultCallback) {
    const serviceName2 = String(this._serviceName || spans[0].resource.attributes[ATTR_SERVICE_NAME] || this.DEFAULT_SERVICE_NAME);
    diag.debug("Zipkin exporter export");
    if (this._isShutdown) {
      setTimeout(() => resultCallback({
        code: ExportResultCode.FAILED,
        error: /* @__PURE__ */ new Error("Exporter has been shutdown")
      }));
      return;
    }
    const promise = new Promise((resolve3) => {
      this._sendSpans(spans, serviceName2, (result) => {
        resolve3();
        resultCallback(result);
      });
    });
    this._sendingPromises.push(promise);
    const popPromise = () => {
      const index = this._sendingPromises.indexOf(promise);
      this._sendingPromises.splice(index, 1);
    };
    promise.then(popPromise, popPromise);
  }
  /**
  * Shutdown exporter. Noop operation in this exporter.
  */
  shutdown() {
    diag.debug("Zipkin exporter shutdown");
    this._isShutdown = true;
    return this.forceFlush();
  }
  /**
  * Exports any pending spans in exporter
  */
  forceFlush() {
    return new Promise((resolve3, reject) => {
      Promise.all(this._sendingPromises).then(() => {
        resolve3();
      }, reject);
    });
  }
  /**
  * if user defines getExportRequestHeaders in config then this will be called
  * every time before send, otherwise it will be replaced with noop in
  * constructor
  * @default noop
  */
  _beforeSend() {
    if (this._getHeaders) this._send = prepareSend(this._urlStr, this._getHeaders());
  }
  /**
  * Transform spans and sends to Zipkin service.
  */
  _sendSpans(spans, serviceName2, done) {
    const zipkinSpans = spans.map((span) => toZipkinSpan(span, String(span.attributes[ATTR_SERVICE_NAME] || span.resource.attributes[ATTR_SERVICE_NAME] || serviceName2), this._statusCodeTagName, this._statusDescriptionTagName));
    this._beforeSend();
    return this._send(zipkinSpans, (result) => {
      if (done) return done(result);
    });
  }
};

// ../../node_modules/.pnpm/@opentelemetry+propagator-b3@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/propagator-b3/dist/constants.mjs
var X_B3_TRACE_ID = "x-b3-traceid";
var X_B3_SPAN_ID = "x-b3-spanid";
var X_B3_SAMPLED = "x-b3-sampled";
var X_B3_PARENT_SPAN_ID = "x-b3-parentspanid";
var X_B3_FLAGS = "x-b3-flags";

// ../../node_modules/.pnpm/@opentelemetry+propagator-b3@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/propagator-b3/dist/types.mjs
var B3InjectEncoding = /* @__PURE__ */ (function(B3InjectEncoding2) {
  B3InjectEncoding2[B3InjectEncoding2["SINGLE_HEADER"] = 0] = "SINGLE_HEADER";
  B3InjectEncoding2[B3InjectEncoding2["MULTI_HEADER"] = 1] = "MULTI_HEADER";
  return B3InjectEncoding2;
})({});

// ../../node_modules/.pnpm/@opentelemetry+propagator-b3@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/propagator-b3/dist/common.mjs
var B3_DEBUG_FLAG_KEY = createContextKey("OpenTelemetry Context Key B3 Debug Flag");

// ../../node_modules/.pnpm/@opentelemetry+propagator-b3@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/propagator-b3/dist/B3MultiPropagator.mjs
var VALID_SAMPLED_VALUES = /* @__PURE__ */ new Set([
  true,
  "true",
  "True",
  "1",
  1
]);
var VALID_UNSAMPLED_VALUES = /* @__PURE__ */ new Set([
  false,
  "false",
  "False",
  "0",
  0
]);
function isValidSampledValue(sampled) {
  return sampled === TraceFlags.SAMPLED || sampled === TraceFlags.NONE;
}
function parseHeader(header) {
  return Array.isArray(header) ? header[0] : header;
}
function getHeaderValue(carrier, getter, key) {
  return parseHeader(getter.get(carrier, key));
}
function getTraceId(carrier, getter) {
  const traceId = getHeaderValue(carrier, getter, X_B3_TRACE_ID);
  if (typeof traceId === "string") return traceId.length === 16 ? traceId.padStart(32, "0") : traceId;
  return "";
}
function getSpanId(carrier, getter) {
  const spanId = getHeaderValue(carrier, getter, X_B3_SPAN_ID);
  if (typeof spanId === "string") return spanId;
  return "";
}
function getDebug(carrier, getter) {
  return getHeaderValue(carrier, getter, "x-b3-flags") === "1" ? "1" : void 0;
}
function getTraceFlags(carrier, getter) {
  const traceFlags = getHeaderValue(carrier, getter, X_B3_SAMPLED);
  if (getDebug(carrier, getter) === "1" || VALID_SAMPLED_VALUES.has(traceFlags)) return TraceFlags.SAMPLED;
  if (traceFlags === void 0 || VALID_UNSAMPLED_VALUES.has(traceFlags)) return TraceFlags.NONE;
}
var B3MultiPropagator = class {
  inject(context2, carrier, setter) {
    const spanContext = trace.getSpanContext(context2);
    if (!spanContext || !isSpanContextValid(spanContext) || isTracingSuppressed(context2)) return;
    const debug = context2.getValue(B3_DEBUG_FLAG_KEY);
    setter.set(carrier, X_B3_TRACE_ID, spanContext.traceId);
    setter.set(carrier, X_B3_SPAN_ID, spanContext.spanId);
    if (debug === "1") setter.set(carrier, X_B3_FLAGS, debug);
    else if (spanContext.traceFlags !== void 0) setter.set(carrier, X_B3_SAMPLED, (TraceFlags.SAMPLED & spanContext.traceFlags) === TraceFlags.SAMPLED ? "1" : "0");
  }
  extract(context2, carrier, getter) {
    const traceId = getTraceId(carrier, getter);
    const spanId = getSpanId(carrier, getter);
    const traceFlags = getTraceFlags(carrier, getter);
    const debug = getDebug(carrier, getter);
    if (isValidTraceId(traceId) && isValidSpanId(spanId) && isValidSampledValue(traceFlags)) {
      context2 = context2.setValue(B3_DEBUG_FLAG_KEY, debug);
      return trace.setSpanContext(context2, {
        traceId,
        spanId,
        isRemote: true,
        traceFlags
      });
    }
    return context2;
  }
  fields() {
    return [
      X_B3_TRACE_ID,
      X_B3_SPAN_ID,
      X_B3_FLAGS,
      X_B3_SAMPLED,
      X_B3_PARENT_SPAN_ID
    ];
  }
};

// ../../node_modules/.pnpm/@opentelemetry+propagator-b3@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/propagator-b3/dist/B3SinglePropagator.mjs
var B3_CONTEXT_REGEX = /((?:[0-9a-f]{16}){1,2})-([0-9a-f]{16})(?:-([01d](?![0-9a-f])))?(?:-([0-9a-f]{16}))?/;
var PADDING = "0".repeat(16);
var SAMPLED_VALUES = /* @__PURE__ */ new Set(["d", "1"]);
var DEBUG_STATE = "d";
function convertToTraceId128(traceId) {
  return traceId.length === 32 ? traceId : `${PADDING}${traceId}`;
}
function convertToTraceFlags(samplingState) {
  if (samplingState && SAMPLED_VALUES.has(samplingState)) return TraceFlags.SAMPLED;
  return TraceFlags.NONE;
}
var B3SinglePropagator = class {
  inject(context2, carrier, setter) {
    const spanContext = trace.getSpanContext(context2);
    if (!spanContext || !isSpanContextValid(spanContext) || isTracingSuppressed(context2)) return;
    const samplingState = context2.getValue(B3_DEBUG_FLAG_KEY) || spanContext.traceFlags & 1;
    const value = `${spanContext.traceId}-${spanContext.spanId}-${samplingState}`;
    setter.set(carrier, "b3", value);
  }
  extract(context2, carrier, getter) {
    const header = getter.get(carrier, "b3");
    const b3Context = Array.isArray(header) ? header[0] : header;
    if (typeof b3Context !== "string") return context2;
    const match = b3Context.match(B3_CONTEXT_REGEX);
    if (!match) return context2;
    const [, extractedTraceId, spanId, samplingState] = match;
    const traceId = convertToTraceId128(extractedTraceId);
    if (!isValidTraceId(traceId) || !isValidSpanId(spanId)) return context2;
    const traceFlags = convertToTraceFlags(samplingState);
    if (samplingState === DEBUG_STATE) context2 = context2.setValue(B3_DEBUG_FLAG_KEY, samplingState);
    return trace.setSpanContext(context2, {
      traceId,
      spanId,
      isRemote: true,
      traceFlags
    });
  }
  fields() {
    return ["b3"];
  }
};

// ../../node_modules/.pnpm/@opentelemetry+propagator-b3@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/propagator-b3/dist/B3Propagator.mjs
var B3Propagator = class {
  _b3MultiPropagator = new B3MultiPropagator();
  _b3SinglePropagator = new B3SinglePropagator();
  _inject;
  _fields;
  constructor(config = {}) {
    if (config.injectEncoding === 1) {
      this._inject = this._b3MultiPropagator.inject;
      this._fields = this._b3MultiPropagator.fields();
    } else {
      this._inject = this._b3SinglePropagator.inject;
      this._fields = this._b3SinglePropagator.fields();
    }
  }
  inject(context2, carrier, setter) {
    if (isTracingSuppressed(context2)) return;
    this._inject(context2, carrier, setter);
  }
  extract(context2, carrier, getter) {
    const header = getter.get(carrier, "b3");
    if (Array.isArray(header) ? header[0] : header) return this._b3SinglePropagator.extract(context2, carrier, getter);
    else return this._b3MultiPropagator.extract(context2, carrier, getter);
  }
  fields() {
    return this._fields;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+context-async-hooks@3.1.1_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/context-async-hooks/dist/AsyncLocalStorageContextManager.mjs
import { AsyncLocalStorage } from "async_hooks";
import { EventEmitter } from "events";
var ADD_LISTENER_METHODS = [
  "addListener",
  "on",
  "once",
  "prependListener",
  "prependOnceListener"
];
var DisposeOnceToken = class {
  _isDisposed = false;
  _previousContext;
  _asyncLocalStorage;
  constructor(previousContext, asyncLocalStorage) {
    this._previousContext = previousContext;
    this._asyncLocalStorage = asyncLocalStorage;
  }
  dispose() {
    if (this._isDisposed) return;
    this._asyncLocalStorage.enterWith(this._previousContext);
    this._isDisposed = true;
  }
};
var AsyncLocalStorageContextManager = class {
  _kOtListeners = /* @__PURE__ */ Symbol("OtListeners");
  _wrapped = false;
  _asyncLocalStorage;
  constructor() {
    this._asyncLocalStorage = new AsyncLocalStorage();
  }
  active() {
    return this._asyncLocalStorage.getStore() ?? ROOT_CONTEXT;
  }
  with(context2, fn, thisArg, ...args) {
    const cb = thisArg == null ? fn : fn.bind(thisArg);
    return this._asyncLocalStorage.run(context2, cb, ...args);
  }
  /**
  * Binds a the certain context or the active one to the target function and then returns the target
  * @param context A context (span) to be bind to target
  * @param target a function or event emitter. When target or one of its callbacks is called,
  *  the provided context will be used as the active context for the duration of the call.
  */
  bind(context2, target) {
    if (target instanceof EventEmitter) return this._bindEventEmitter(context2, target);
    if (typeof target === "function") return this._bindFunction(context2, target);
    return target;
  }
  _bindFunction(context2, target) {
    const manager = this;
    const contextWrapper = function(...args) {
      return manager.with(context2, () => target.apply(this, args));
    };
    Object.defineProperty(contextWrapper, "length", {
      enumerable: false,
      configurable: true,
      writable: false,
      value: target.length
    });
    return contextWrapper;
  }
  /**
  * By default, EventEmitter call their callback with their context, which we do
  * not want, instead we will bind a specific context to all callbacks that
  * go through it.
  * @param context the context we want to bind
  * @param ee EventEmitter an instance of EventEmitter to patch
  */
  _bindEventEmitter(context2, ee) {
    if (this._getPatchMap(ee) !== void 0) return ee;
    this._createPatchMap(ee);
    ADD_LISTENER_METHODS.forEach((methodName) => {
      if (ee[methodName] === void 0) return;
      ee[methodName] = this._patchAddListener(ee, ee[methodName], context2);
    });
    if (typeof ee.removeListener === "function") ee.removeListener = this._patchRemoveListener(ee, ee.removeListener);
    if (typeof ee.off === "function") ee.off = this._patchRemoveListener(ee, ee.off);
    if (typeof ee.removeAllListeners === "function") ee.removeAllListeners = this._patchRemoveAllListeners(ee, ee.removeAllListeners);
    return ee;
  }
  /**
  * Patch methods that remove a given listener so that we match the "patched"
  * version of that listener (the one that propagate context).
  * @param ee EventEmitter instance
  * @param original reference to the patched method
  */
  _patchRemoveListener(ee, original) {
    const contextManager = this;
    return function(event, listener) {
      const events = contextManager._getPatchMap(ee)?.[event];
      if (events === void 0) return original.call(this, event, listener);
      const patchedListener = events.get(listener);
      return original.call(this, event, patchedListener || listener);
    };
  }
  /**
  * Patch methods that remove all listeners so we remove our
  * internal references for a given event.
  * @param ee EventEmitter instance
  * @param original reference to the patched method
  */
  _patchRemoveAllListeners(ee, original) {
    const contextManager = this;
    return function(event) {
      const map = contextManager._getPatchMap(ee);
      if (map !== void 0) {
        if (arguments.length === 0) contextManager._createPatchMap(ee);
        else if (map[event] !== void 0) delete map[event];
      }
      return original.apply(this, arguments);
    };
  }
  /**
  * Patch methods on an event emitter instance that can add listeners so we
  * can force them to propagate a given context.
  * @param ee EventEmitter instance
  * @param original reference to the patched method
  * @param [context] context to propagate when calling listeners
  */
  _patchAddListener(ee, original, context2) {
    const contextManager = this;
    return function(event, listener) {
      if (contextManager._wrapped) return original.call(this, event, listener);
      let map = contextManager._getPatchMap(ee);
      if (map === void 0) map = contextManager._createPatchMap(ee);
      let listeners = map[event];
      if (listeners === void 0) {
        listeners = /* @__PURE__ */ new WeakMap();
        map[event] = listeners;
      }
      const patchedListener = contextManager.bind(context2, listener);
      listeners.set(listener, patchedListener);
      contextManager._wrapped = true;
      try {
        return original.call(this, event, patchedListener);
      } finally {
        contextManager._wrapped = false;
      }
    };
  }
  _createPatchMap(ee) {
    const map = /* @__PURE__ */ Object.create(null);
    ee[this._kOtListeners] = map;
    return map;
  }
  _getPatchMap(ee) {
    return ee[this._kOtListeners];
  }
  enable() {
    return this;
  }
  disable() {
    this._asyncLocalStorage.disable();
    return this;
  }
  /**
  * Imperatively sets `context` as active for the current async execution chain
  * and operations spawned from it. Returns a {@link ContextManagementToken} whose `dispose()`
  * restores the previous context (see {@link ContextManager.attach}).
  *
  * On Node.js 25.9+, delegates to `AsyncLocalStorage.withScope()` which returns
  * a native `RunScope`. On older Node.js versions, falls back to `enterWith()` with
  * a manual token.
  *
  * **Caveat for async functions:** Both `withScope()` and `enterWith()` affect the
  * entire current async execution chain. If `attach()` is called inside an async
  * function before the first `await`, the context change will leak into the caller's
  * context and remain active there until something else restores it. Prefer `with()`
  * for async code.
  *
  * @experimental This API is experimental and may change in minor releases without prior notice.
  */
  attach(context2) {
    const withScope = this._asyncLocalStorage.withScope;
    if (withScope) return withScope.call(this._asyncLocalStorage, context2);
    const previousContext = this.active();
    this._asyncLocalStorage.enterWith(context2);
    return new DisposeOnceToken(previousContext, this._asyncLocalStorage);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-metrics-otlp-grpc@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-metrics-otlp-grpc/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_OTLP_GRPC_METRIC_EXPORTER = "otlp_grpc_metric_exporter";

// ../../node_modules/.pnpm/@opentelemetry+exporter-metrics-otlp-http@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-metrics-otlp-http/dist/OTLPMetricExporterBase.mjs
var CumulativeTemporalitySelector = () => AggregationTemporality.CUMULATIVE;
var DeltaTemporalitySelector = (instrumentType) => {
  switch (instrumentType) {
    case InstrumentType.COUNTER:
    case InstrumentType.OBSERVABLE_COUNTER:
    case InstrumentType.GAUGE:
    case InstrumentType.HISTOGRAM:
    case InstrumentType.OBSERVABLE_GAUGE:
      return AggregationTemporality.DELTA;
    case InstrumentType.UP_DOWN_COUNTER:
    case InstrumentType.OBSERVABLE_UP_DOWN_COUNTER:
      return AggregationTemporality.CUMULATIVE;
  }
};
var LowMemoryTemporalitySelector = (instrumentType) => {
  switch (instrumentType) {
    case InstrumentType.COUNTER:
    case InstrumentType.HISTOGRAM:
      return AggregationTemporality.DELTA;
    case InstrumentType.GAUGE:
    case InstrumentType.UP_DOWN_COUNTER:
    case InstrumentType.OBSERVABLE_UP_DOWN_COUNTER:
    case InstrumentType.OBSERVABLE_COUNTER:
    case InstrumentType.OBSERVABLE_GAUGE:
      return AggregationTemporality.CUMULATIVE;
  }
};
function chooseTemporalitySelectorFromEnvironment() {
  const configuredTemporality = (getStringFromEnv("OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE") ?? "cumulative").toLowerCase();
  if (configuredTemporality === "cumulative") return CumulativeTemporalitySelector;
  if (configuredTemporality === "delta") return DeltaTemporalitySelector;
  if (configuredTemporality === "lowmemory") return LowMemoryTemporalitySelector;
  diag.warn(`OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE is set to '${configuredTemporality}', but only 'cumulative' and 'delta' are allowed. Using default ('cumulative') instead.`);
  return CumulativeTemporalitySelector;
}
function chooseTemporalitySelector(temporalityPreference) {
  if (temporalityPreference != null) {
    if (temporalityPreference === 0) return DeltaTemporalitySelector;
    else if (temporalityPreference === 2) return LowMemoryTemporalitySelector;
    return CumulativeTemporalitySelector;
  }
  return chooseTemporalitySelectorFromEnvironment();
}
var DEFAULT_AGGREGATION2 = Object.freeze({ type: AggregationType.DEFAULT });
function chooseAggregationSelector(config) {
  return config?.aggregationPreference ?? (() => DEFAULT_AGGREGATION2);
}
var OTLPMetricExporterBase = class extends OTLPExporterBase {
  _aggregationTemporalitySelector;
  _aggregationSelector;
  constructor(delegate, config) {
    super(delegate);
    this._aggregationSelector = chooseAggregationSelector(config);
    this._aggregationTemporalitySelector = chooseTemporalitySelector(config?.temporalityPreference);
  }
  selectAggregation(instrumentType) {
    return this._aggregationSelector(instrumentType);
  }
  selectAggregationTemporality(instrumentType) {
    return this._aggregationTemporalitySelector(instrumentType);
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-metrics-otlp-http@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-metrics-otlp-http/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_METRIC_EXPORTER = "otlp_http_metric_exporter";

// ../../node_modules/.pnpm/@opentelemetry+exporter-metrics-otlp-http@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-metrics-otlp-http/dist/platform/node/OTLPMetricExporter.mjs
var OTLPMetricExporter = class extends OTLPMetricExporterBase {
  _url;
  constructor(config) {
    super(createOtlpHttpExportDelegate(convertLegacyHttpOptions(config ?? {}, "METRICS", "v1/metrics", { "Content-Type": "application/json" }), JsonMetricsSerializer, OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_METRIC_EXPORTER, MetricsExporterMetricsHelper, config?.selfObsMeterProvider), config);
    this._url = config?.url;
  }
  /**
  * Sets the meter provider to use to collect metrics for the exporter itself.
  * @experimental This method is experimental and is subject to breaking changes in minor releases.
  */
  setSelfObsMeterProvider(meterProvider) {
    this.setMetrics(createOtlpHttpExporterMetrics(OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_METRIC_EXPORTER, MetricsExporterMetricsHelper, this._url, meterProvider));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-metrics-otlp-grpc@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-metrics-otlp-grpc/dist/OTLPMetricExporter.mjs
var OTLPMetricExporter2 = class extends OTLPMetricExporterBase {
  _url;
  constructor(config) {
    super(createOtlpGrpcExportDelegate(convertLegacyOtlpGrpcOptions(config ?? {}, "METRICS"), ProtobufMetricsSerializer, OTEL_COMPONENT_TYPE_VALUE_OTLP_GRPC_METRIC_EXPORTER, MetricsExporterMetricsHelper, config?.selfObsMeterProvider, "MetricsExportService", "/opentelemetry.proto.collector.metrics.v1.MetricsService/Export"), config);
    this._url = config?.url;
  }
  /**
  * Sets the meter provider to use to collect metrics for the exporter itself.
  * @experimental This method is experimental and is subject to breaking changes in minor releases.
  */
  setSelfObsMeterProvider(meterProvider) {
    this.setMetrics(createOtlpGrpcExporterMetrics(OTEL_COMPONENT_TYPE_VALUE_OTLP_GRPC_METRIC_EXPORTER, MetricsExporterMetricsHelper, this._url, meterProvider));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-metrics-otlp-proto@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-metrics-otlp-proto/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_METRIC_EXPORTER2 = "otlp_http_metric_exporter";

// ../../node_modules/.pnpm/@opentelemetry+exporter-metrics-otlp-proto@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-metrics-otlp-proto/dist/platform/node/OTLPMetricExporter.mjs
var OTLPMetricExporter3 = class extends OTLPMetricExporterBase {
  _url;
  constructor(config) {
    super(createOtlpHttpExportDelegate(convertLegacyHttpOptions(config ?? {}, "METRICS", "v1/metrics", { "Content-Type": "application/x-protobuf" }), ProtobufMetricsSerializer, OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_METRIC_EXPORTER2, MetricsExporterMetricsHelper, config?.selfObsMeterProvider), config);
    this._url = config?.url;
  }
  /**
  * Sets the meter provider to use to collect metrics for the exporter itself.
  * @experimental This method is experimental and is subject to breaking changes in minor releases.
  */
  setSelfObsMeterProvider(meterProvider) {
    this.setMetrics(createOtlpHttpExporterMetrics(OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_METRIC_EXPORTER2, MetricsExporterMetricsHelper, this._url, meterProvider));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-prometheus@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-prometheus/dist/PrometheusSerializer.mjs
var ATTR_OTEL_SCOPE_SCHEMA_URL = "otel.scope.schema_url";
function createPrometheusMetadata(help, unit, type) {
  return {
    help,
    unit,
    type
  };
}
function escapeString(str) {
  return str.replace(/\\/g, "\\\\").replace(/\n/g, "\\n");
}
function quoteDiagnosticValue(value) {
  return JSON.stringify(value);
}
function escapeAttributeValue(val = "") {
  let str;
  if (typeof val !== "string") str = JSON.stringify(val);
  else str = val;
  return escapeString(str).replace(/"/g, '\\"');
}
var invalidCharacterRegex = /[^a-z0-9_]/gi;
var multipleUnderscoreRegex = /_{2,}/g;
function sanitizePrometheusMetricName(name) {
  return name.replace(invalidCharacterRegex, "_").replace(multipleUnderscoreRegex, "_");
}
function enforcePrometheusNamingConvention(name, data) {
  if (!name.endsWith("_total") && data.dataPointType === DataPointType.SUM && data.isMonotonic) name = name + "_total";
  return name;
}
function valueString(value) {
  if (value === Infinity) return "+Inf";
  else if (value === -Infinity) return "-Inf";
  else return `${value}`;
}
function toPrometheusType(metricData) {
  switch (metricData.dataPointType) {
    case DataPointType.SUM:
      if (metricData.isMonotonic) return "counter";
      return "gauge";
    case DataPointType.GAUGE:
      return "gauge";
    case DataPointType.HISTOGRAM:
      return "histogram";
    default:
      return "untyped";
  }
}
function stringify(metricName, attributes, value, timestamp, additionalAttributes) {
  let hasAttribute = false;
  let attributesStr = "";
  for (const [key, val] of Object.entries(attributes)) {
    const sanitizedAttributeName = sanitizePrometheusMetricName(key);
    hasAttribute = true;
    attributesStr += `${attributesStr.length > 0 ? "," : ""}${sanitizedAttributeName}="${escapeAttributeValue(val)}"`;
  }
  if (additionalAttributes) for (const [key, val] of Object.entries(additionalAttributes)) {
    const sanitizedAttributeName = sanitizePrometheusMetricName(key);
    hasAttribute = true;
    attributesStr += `${attributesStr.length > 0 ? "," : ""}${sanitizedAttributeName}="${escapeAttributeValue(val)}"`;
  }
  if (hasAttribute) metricName += `{${attributesStr}}`;
  return `${metricName} ${valueString(value)}${timestamp !== void 0 ? " " + String(timestamp) : ""}
`;
}
var NO_REGISTERED_METRICS = "# no registered metrics";
var PrometheusSerializer = class {
  _prefix;
  _appendTimestamp;
  _additionalAttributes;
  _withResourceConstantLabels;
  _withoutScopeInfo;
  _withoutTargetInfo;
  _previousMetadataConflicts = /* @__PURE__ */ new Set();
  constructor(prefix, appendTimestamp = false, withResourceConstantLabels, withoutTargetInfo, withoutScopeInfo) {
    if (prefix) this._prefix = prefix + "_";
    this._appendTimestamp = appendTimestamp;
    this._withResourceConstantLabels = withResourceConstantLabels;
    this._withoutScopeInfo = !!withoutScopeInfo;
    this._withoutTargetInfo = !!withoutTargetInfo;
  }
  serialize(resourceMetrics) {
    let str = "";
    let resource = "";
    const metricFamilies = this._collectMetricFamilies(resourceMetrics);
    this._additionalAttributes = this._filterResourceConstantLabels(resourceMetrics.resource.attributes, this._withResourceConstantLabels);
    for (const [name, family] of metricFamilies) {
      if (family.metadata === void 0) continue;
      let writeMetadata = true;
      if (name === "target_info" && !this._withoutTargetInfo) {
        resource = this._serializeResource(resourceMetrics.resource, family.metadata, writeMetadata);
        writeMetadata = false;
      }
      for (const { metric, scope } of family.metrics) {
        const metricStr = this._serializeMetricData(metric, scope, name, family.metadata, writeMetadata);
        if (metricStr) {
          str += metricStr + "\n";
          writeMetadata = false;
        }
      }
    }
    if (str === "") str += NO_REGISTERED_METRICS;
    return resource + str;
  }
  _filterResourceConstantLabels(attributes, pattern) {
    if (pattern) {
      const filteredAttributes = {};
      for (const [key, value] of Object.entries(attributes)) if (key.match(pattern)) filteredAttributes[key] = value;
      return filteredAttributes;
    }
  }
  _warnMetadataConflict(currentMetadataConflicts, kind, name, firstValue, secondValue, selected) {
    const key = `${kind}:${name}:${selected ?? ""}`;
    if (currentMetadataConflicts.has(key)) return;
    currentMetadataConflicts.add(key);
    if (this._previousMetadataConflicts.has(key)) return;
    const formattedValues = `${quoteDiagnosticValue(firstValue)}, ${quoteDiagnosticValue(secondValue)}`;
    if (selected === void 0) diag.warn(`Conflicting ${kind} comments for metric "${name}": ${formattedValues}; dropping the metric.`);
    else diag.warn(`Conflicting ${kind} comments for metric "${name}": ${formattedValues}; exporting ${quoteDiagnosticValue(selected)}.`);
  }
  _collectMetricFamilies(resourceMetrics) {
    const metricFamilies = /* @__PURE__ */ new Map();
    const currentMetadataConflicts = /* @__PURE__ */ new Set();
    if (!this._withoutTargetInfo) metricFamilies.set("target_info", {
      metadata: createPrometheusMetadata("Target metadata", "", "gauge"),
      metrics: []
    });
    for (const scopeMetrics of resourceMetrics.scopeMetrics) for (const metric of scopeMetrics.metrics) {
      const name = this._getPrometheusMetricName(metric);
      if (name === void 0) continue;
      const type = toPrometheusType(metric);
      const family = metricFamilies.get(name);
      if (family === void 0) {
        metricFamilies.set(name, {
          metadata: createPrometheusMetadata(metric.descriptor.description, metric.descriptor.unit, type),
          metrics: [{
            metric,
            scope: scopeMetrics.scope
          }]
        });
        continue;
      }
      const metadata = family.metadata;
      if (metadata === void 0) continue;
      if (metadata.type !== type) {
        this._warnMetadataConflict(currentMetadataConflicts, "TYPE", name, metadata.type, type, void 0);
        family.metadata = void 0;
        family.metrics = [];
        continue;
      }
      family.metrics.push({
        metric,
        scope: scopeMetrics.scope
      });
    }
    for (const [name, family] of metricFamilies) {
      const metadata = family.metadata;
      if (metadata === void 0) continue;
      for (const { metric } of family.metrics) {
        const { description: help, unit } = metric.descriptor;
        if (help) {
          if (!metadata.help) metadata.help = help;
          else if (metadata.help !== help) this._warnMetadataConflict(currentMetadataConflicts, "HELP", name, metadata.help, help, metadata.help);
        }
        if (unit) {
          if (!metadata.unit) metadata.unit = unit;
          else if (metadata.unit !== unit) this._warnMetadataConflict(currentMetadataConflicts, "UNIT", name, metadata.unit, unit, metadata.unit);
        }
      }
    }
    this._previousMetadataConflicts = currentMetadataConflicts;
    return metricFamilies;
  }
  _serializeMetricData(metricData, scope, normalizedName, metadata, writeMetadata = true) {
    const name = normalizedName ?? this._getPrometheusMetricName(metricData);
    if (name === void 0) return "";
    const currentMetadata = metadata ?? createPrometheusMetadata(metricData.descriptor.description, metricData.descriptor.unit, toPrometheusType(metricData));
    const help = `# HELP ${name} ${escapeString(currentMetadata.help || "description missing")}`;
    const unit = currentMetadata.unit ? `
# UNIT ${name} ${escapeString(currentMetadata.unit)}` : "";
    const type = `# TYPE ${name} ${currentMetadata.type}`;
    const dataPointType = metricData.dataPointType;
    let additionalAttributes;
    if (this._withoutScopeInfo) additionalAttributes = this._additionalAttributes;
    else {
      const scopeInfo = { [ATTR_OTEL_SCOPE_NAME]: scope.name };
      if (scope.schemaUrl) scopeInfo[ATTR_OTEL_SCOPE_SCHEMA_URL] = scope.schemaUrl;
      if (scope.version) scopeInfo[ATTR_OTEL_SCOPE_VERSION] = scope.version;
      additionalAttributes = Object.assign(scopeInfo, this._additionalAttributes);
    }
    let results = "";
    switch (dataPointType) {
      case DataPointType.SUM:
      case DataPointType.GAUGE:
        results = metricData.dataPoints.map((it) => this._serializeSingularDataPoint(name, metricData, it, additionalAttributes)).join("");
        break;
      case DataPointType.HISTOGRAM:
        results = metricData.dataPoints.map((it) => this._serializeHistogramDataPoint(name, metricData, it, additionalAttributes)).join("");
        break;
      default:
        diag.error(`Unrecognizable DataPointType: ${dataPointType} for metric "${name}"`);
    }
    return `${writeMetadata ? `${help}${unit}
${type}
` : ""}${results}`.trim();
  }
  _getPrometheusMetricName(metricData) {
    let name = sanitizePrometheusMetricName(escapeString(metricData.descriptor.name));
    if (this._prefix) name = `${this._prefix}${name}`;
    if (name === "") {
      diag.error(`Normalization for metric "${metricData.descriptor.name}" resulted in empty name`);
      return;
    } else if (name === "_") {
      diag.error(`Normalization for metric "${metricData.descriptor.name}" resulted in an invalid name: "_"`);
      return;
    } else if (name[0] >= "0" && name[0] <= "9") name = `_${name}`;
    return enforcePrometheusNamingConvention(name, metricData);
  }
  _serializeSingularDataPoint(name, data, dataPoint, additionalAttributes) {
    let results = "";
    const { value, attributes } = dataPoint;
    const timestamp = hrTimeToMilliseconds(dataPoint.endTime);
    results += stringify(name, attributes, value, this._appendTimestamp ? timestamp : void 0, additionalAttributes);
    return results;
  }
  _serializeHistogramDataPoint(name, data, dataPoint, additionalAttributes) {
    let results = "";
    const attributes = dataPoint.attributes;
    const histogram = dataPoint.value;
    const timestamp = hrTimeToMilliseconds(dataPoint.endTime);
    for (const key of ["count", "sum"]) {
      const value = histogram[key];
      if (value != null) results += stringify(name + "_" + key, attributes, value, this._appendTimestamp ? timestamp : void 0, additionalAttributes);
    }
    let cumulativeSum = 0;
    const countEntries = histogram.buckets.counts.entries();
    let infiniteBoundaryDefined = false;
    for (const [idx, val] of countEntries) {
      cumulativeSum += val;
      const upperBound = histogram.buckets.boundaries[idx];
      if (upperBound === void 0 && infiniteBoundaryDefined) break;
      if (upperBound === Infinity) infiniteBoundaryDefined = true;
      results += stringify(name + "_bucket", attributes, cumulativeSum, this._appendTimestamp ? timestamp : void 0, Object.assign({}, additionalAttributes, { le: upperBound === void 0 || upperBound === Infinity ? "+Inf" : String(upperBound) }));
    }
    return results;
  }
  _serializeResource(resource, metadata = createPrometheusMetadata("Target metadata", "", "gauge"), writeMetadata = true) {
    if (this._withoutTargetInfo === true) return "";
    const name = "target_info";
    const help = `# HELP ${name} ${escapeString(metadata.help)}`;
    const unit = metadata.unit ? `
# UNIT ${name} ${escapeString(metadata.unit)}` : "";
    const type = `# TYPE ${name} ${metadata.type}`;
    const results = stringify(name, resource.attributes, 1).trim();
    return `${writeMetadata ? `${help}${unit}
${type}
` : ""}${results}
`;
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-prometheus@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-prometheus/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_PROMETHEUS_HTTP_TEXT_METRIC_EXPORTER = "prometheus_http_text_metric_exporter";

// ../../node_modules/.pnpm/@opentelemetry+exporter-prometheus@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-prometheus/dist/PrometheusExporter.mjs
import { createServer } from "http";
import { URL as URL3 } from "url";
var PrometheusExporter = class PrometheusExporter2 extends MetricReader {
  static DEFAULT_OPTIONS = {
    host: "localhost",
    port: 9464,
    endpoint: "/metrics",
    prefix: "",
    appendTimestamp: false,
    withResourceConstantLabels: void 0,
    withoutScopeInfo: false,
    withoutTargetInfo: false
  };
  _host;
  _port;
  _baseUrl;
  _endpoint;
  _server;
  _prefix;
  _appendTimestamp;
  _serializer;
  _startServerPromise;
  /**
  * Constructor
  * @param config Exporter configuration
  * @param callback Callback to be called after a server was started
  */
  constructor(config = {}, callback = () => {
  }) {
    super({
      aggregationSelector: (_instrumentType) => {
        return { type: AggregationType.DEFAULT };
      },
      aggregationTemporalitySelector: (_instrumentType) => AggregationTemporality.CUMULATIVE,
      otelComponentType: OTEL_COMPONENT_TYPE_VALUE_PROMETHEUS_HTTP_TEXT_METRIC_EXPORTER,
      metricProducers: config.metricProducers
    });
    this._host = config.host || PrometheusExporter2.DEFAULT_OPTIONS.host;
    this._port = config.port || PrometheusExporter2.DEFAULT_OPTIONS.port;
    this._prefix = config.prefix || PrometheusExporter2.DEFAULT_OPTIONS.prefix;
    this._appendTimestamp = typeof config.appendTimestamp === "boolean" ? config.appendTimestamp : PrometheusExporter2.DEFAULT_OPTIONS.appendTimestamp;
    const _withResourceConstantLabels = config.withResourceConstantLabels || PrometheusExporter2.DEFAULT_OPTIONS.withResourceConstantLabels;
    const _withoutScopeInfo = config.withoutScopeInfo || PrometheusExporter2.DEFAULT_OPTIONS.withoutScopeInfo;
    const _withoutTargetInfo = config.withoutTargetInfo || PrometheusExporter2.DEFAULT_OPTIONS.withoutTargetInfo;
    this._server = createServer(this._requestHandler).unref();
    this._serializer = new PrometheusSerializer(this._prefix, this._appendTimestamp, _withResourceConstantLabels, _withoutTargetInfo, _withoutScopeInfo);
    this._baseUrl = `http://${this._host}:${this._port}/`;
    this._endpoint = (config.endpoint || PrometheusExporter2.DEFAULT_OPTIONS.endpoint).replace(/^([^/])/, "/$1");
    if (config.preventServerStart !== true) this.startServer().then(callback, (err) => {
      diag.error(err);
      callback(err);
    });
    else if (callback) queueMicrotask(callback);
  }
  async onForceFlush() {
  }
  /**
  * Shuts down the export server and clears the registry
  */
  onShutdown() {
    return this.stopServer();
  }
  /**
  * Stops the Prometheus export server
  */
  stopServer() {
    if (!this._server) {
      diag.debug("Prometheus stopServer() was called but server was never started.");
      return Promise.resolve();
    } else return new Promise((resolve3) => {
      this._server.close((err) => {
        if (!err) diag.debug("Prometheus exporter was stopped");
        else if (err.code !== "ERR_SERVER_NOT_RUNNING") globalErrorHandler(err);
        resolve3();
      });
    });
  }
  /**
  * Starts the Prometheus export server
  */
  startServer() {
    this._startServerPromise ??= new Promise((resolve3, reject) => {
      this._server.once("error", reject);
      this._server.listen({
        port: this._port,
        host: this._host
      }, () => {
        diag.debug(`Prometheus exporter server started: ${this._host}:${this._port}/${this._endpoint}`);
        resolve3();
      });
    });
    return this._startServerPromise;
  }
  /**
  * Request handler that responds with the current state of metrics
  * @param _request Incoming HTTP request of server instance
  * @param response HTTP response object used to response to request
  */
  getMetricsRequestHandler(_request, response) {
    this._exportMetrics(response);
  }
  /**
  * Request handler used by http library to respond to incoming requests
  * for the current state of metrics by the Prometheus backend.
  *
  * @param request Incoming HTTP request to export server
  * @param response HTTP response object used to respond to request
  */
  _requestHandler = (request, response) => {
    let pathname;
    try {
      if (request.url != null) pathname = new URL3(request.url, this._baseUrl).pathname;
    } catch {
      response.statusCode = 400;
      response.end("Bad Request");
      return;
    }
    if (pathname === this._endpoint) this._exportMetrics(response);
    else this._notFound(response);
  };
  /**
  * Responds to incoming message with current state of all metrics.
  */
  _exportMetrics = (response) => {
    response.statusCode = 200;
    response.setHeader("content-type", "text/plain");
    this.collect().then((collectionResult) => {
      const { resourceMetrics, errors } = collectionResult;
      if (errors.length) diag.error("PrometheusExporter: metrics collection errors", ...errors);
      response.end(this._serializer.serialize(resourceMetrics));
    }, (err) => {
      response.end(`# failed to export metrics: ${err}`);
    });
  };
  /**
  * Responds with 404 status code to all requests that do not match the configured endpoint.
  */
  _notFound = (response) => {
    response.statusCode = 404;
    response.end();
  };
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-node@0.301.2_@opentelemetry+api@1.10.0_supports-color@8.1.1/node_modules/@opentelemetry/sdk-node/dist/utils.mjs
var RESOURCE_DETECTOR_ENVIRONMENT = "env";
var RESOURCE_DETECTOR_HOST = "host";
var RESOURCE_DETECTOR_OS = "os";
var RESOURCE_DETECTOR_PROCESS = "process";
var RESOURCE_DETECTOR_SERVICE_INSTANCE_ID = "serviceinstance";
function getResourceDetectorsFromEnv() {
  const resourceDetectors = /* @__PURE__ */ new Map([
    [RESOURCE_DETECTOR_HOST, hostDetector],
    [RESOURCE_DETECTOR_OS, osDetector],
    [RESOURCE_DETECTOR_SERVICE_INSTANCE_ID, serviceInstanceIdDetector],
    [RESOURCE_DETECTOR_PROCESS, processDetector],
    [RESOURCE_DETECTOR_ENVIRONMENT, envDetector]
  ]);
  const resourceDetectorsFromEnv = getStringListFromEnv("OTEL_NODE_RESOURCE_DETECTORS") ?? ["all"];
  if (resourceDetectorsFromEnv.includes("all")) return [...resourceDetectors.values()].flat();
  if (resourceDetectorsFromEnv.includes("none")) return [];
  return resourceDetectorsFromEnv.flatMap((detector) => {
    const resourceDetector = resourceDetectors.get(detector);
    if (!resourceDetector) diag.warn(`Invalid resource detector "${detector}" specified in the environment variable OTEL_NODE_RESOURCE_DETECTORS`);
    return resourceDetector || [];
  });
}
function getOtlpProtocolFromEnv() {
  return getStringFromEnv("OTEL_EXPORTER_OTLP_TRACES_PROTOCOL") ?? getStringFromEnv("OTEL_EXPORTER_OTLP_PROTOCOL") ?? "http/protobuf";
}
function getOtlpExporterFromEnv() {
  const protocol = getOtlpProtocolFromEnv();
  switch (protocol) {
    case "grpc":
      return new OTLPTraceExporter3();
    case "http/json":
      return new OTLPTraceExporter();
    case "http/protobuf":
      return new OTLPTraceExporter2();
    default:
      diag.warn(`Unsupported OTLP traces protocol: ${protocol}. Using http/protobuf.`);
      return new OTLPTraceExporter2();
  }
}
function getSpanProcessorsFromEnv(selfObsMeterProvider) {
  const exportersMap = /* @__PURE__ */ new Map([
    ["otlp", () => getOtlpExporterFromEnv()],
    ["zipkin", () => new ZipkinExporter()],
    ["console", () => new ConsoleSpanExporter()]
  ]);
  const exporters = [];
  const processors = [];
  let traceExportersList = Array.from(new Set(getStringListFromEnv("OTEL_TRACES_EXPORTER"))).filter((s) => s !== "null");
  if (traceExportersList[0] === "none") {
    diag.warn('OTEL_TRACES_EXPORTER contains "none". SDK will not be initialized.');
    return [];
  }
  if (traceExportersList.length === 0) {
    diag.debug("OTEL_TRACES_EXPORTER is empty. Using default otlp exporter.");
    traceExportersList = ["otlp"];
  } else if (traceExportersList.length > 1 && traceExportersList.includes("none")) {
    diag.warn('OTEL_TRACES_EXPORTER contains "none" along with other exporters. Using default otlp exporter.');
    traceExportersList = ["otlp"];
  }
  for (const name of traceExportersList) {
    const exporter = exportersMap.get(name)?.();
    if (exporter) exporters.push(exporter);
    else diag.warn(`Unrecognized OTEL_TRACES_EXPORTER value: ${name}.`);
  }
  for (const exp of exporters) if (exp instanceof ConsoleSpanExporter) processors.push(new SimpleSpanProcessor({
    exporter: exp,
    selfObsMeterProvider
  }));
  else processors.push(createBatchSpanProcessorFromEnv(exp, selfObsMeterProvider));
  if (exporters.length === 0) diag.warn("Unable to set up trace exporter(s) due to invalid exporter and/or protocol values.");
  return processors;
}
function getPropagatorFromEnv() {
  const propagatorsEnvVarValue = getStringListFromEnv("OTEL_PROPAGATORS");
  if (propagatorsEnvVarValue == null) return;
  if (propagatorsEnvVarValue.includes("none")) return null;
  const propagatorsFactory = /* @__PURE__ */ new Map([
    ["tracecontext", () => new W3CTraceContextPropagator()],
    ["baggage", () => new W3CBaggagePropagator()],
    ["b3", () => new B3Propagator()],
    ["b3multi", () => new B3Propagator({ injectEncoding: B3InjectEncoding.MULTI_HEADER })]
  ]);
  const uniquePropagatorNames = Array.from(new Set(propagatorsEnvVarValue));
  const validPropagators = [];
  uniquePropagatorNames.forEach((name) => {
    const propagator = propagatorsFactory.get(name)?.();
    if (!propagator) {
      diag.warn(`Propagator "${name}" requested through environment variable is unavailable.`);
      return;
    }
    validPropagators.push(propagator);
  });
  if (validPropagators.length === 0) return null;
  else if (uniquePropagatorNames.length === 1) return validPropagators[0];
  else return new CompositePropagator({ propagators: validPropagators });
}
function setupContextManager(contextManager) {
  if (contextManager === null) return;
  if (contextManager === void 0) {
    const defaultContextManager = new AsyncLocalStorageContextManager();
    defaultContextManager.enable();
    context.setGlobalContextManager(defaultContextManager);
    return;
  }
  contextManager.enable();
  context.setGlobalContextManager(contextManager);
}
function setupPropagator(propagator) {
  if (propagator === null) return;
  if (propagator === void 0) {
    propagation.setGlobalPropagator(new CompositePropagator({ propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator()] }));
    return;
  }
  propagation.setGlobalPropagator(propagator);
}
function getNonNegativeNumberFromEnv(envVarName) {
  const value = getNumberFromEnv(envVarName);
  if (value != null && value <= 0) {
    diag.warn(`${envVarName} (${value}) is invalid, expected number greater than 0, using default.`);
    return;
  }
  return value;
}
function getPeriodicExportingMetricReaderFromEnv(exporter) {
  const defaultTimeoutMillis = 3e4;
  const defaultIntervalMillis = 6e4;
  const rawExportIntervalMillis = getNonNegativeNumberFromEnv("OTEL_METRIC_EXPORT_INTERVAL");
  const rawExportTimeoutMillis = getNonNegativeNumberFromEnv("OTEL_METRIC_EXPORT_TIMEOUT");
  const exportIntervalMillis = rawExportIntervalMillis ?? defaultIntervalMillis;
  let exportTimeoutMillis = rawExportTimeoutMillis ?? defaultTimeoutMillis;
  if (exportTimeoutMillis > exportIntervalMillis) {
    const timeoutSource = rawExportTimeoutMillis != null ? rawExportTimeoutMillis.toString() : `${defaultTimeoutMillis}, default`;
    const intervalSource = rawExportIntervalMillis != null ? rawExportIntervalMillis.toString() : `${defaultIntervalMillis}, default`;
    const bothSetByUser = rawExportTimeoutMillis != null && rawExportIntervalMillis != null;
    const logMessage = `OTEL_METRIC_EXPORT_TIMEOUT (${timeoutSource}) is greater than OTEL_METRIC_EXPORT_INTERVAL (${intervalSource}). Clamping timeout to interval value.`;
    if (bothSetByUser) diag.warn(logMessage);
    else diag.info(logMessage);
    exportTimeoutMillis = exportIntervalMillis;
  }
  return new PeriodicExportingMetricReader({
    exportTimeoutMillis,
    exportIntervalMillis,
    exporter
  });
}
function getOtlpMetricExporterFromEnv() {
  const protocol = (getStringFromEnv("OTEL_EXPORTER_OTLP_METRICS_PROTOCOL") ?? getStringFromEnv("OTEL_EXPORTER_OTLP_PROTOCOL"))?.trim() || "http/protobuf";
  switch (protocol) {
    case "grpc":
      return new OTLPMetricExporter2();
    case "http/json":
      return new OTLPMetricExporter();
    case "http/protobuf":
      return new OTLPMetricExporter3();
  }
  diag.warn(`Unsupported OTLP metrics protocol: "${protocol}". Using http/protobuf.`);
  return new OTLPMetricExporter3();
}
function getMetricReadersFromEnv() {
  const metricReaders = [];
  const enabledExporters = Array.from(new Set(getStringListFromEnv("OTEL_METRICS_EXPORTER") ?? []));
  if (enabledExporters.length === 0) {
    diag.debug("OTEL_METRICS_EXPORTER is empty. Using default otlp exporter.");
    enabledExporters.push("otlp");
  }
  if (enabledExporters.includes("none")) {
    diag.info('OTEL_METRICS_EXPORTER contains "none". Metric provider will not be initialized.');
    return metricReaders;
  }
  enabledExporters.forEach((exporter) => {
    if (exporter === "otlp") metricReaders.push(getPeriodicExportingMetricReaderFromEnv(getOtlpMetricExporterFromEnv()));
    else if (exporter === "console") metricReaders.push(new PeriodicExportingMetricReader({ exporter: new ConsoleMetricExporter() }));
    else if (exporter === "prometheus") metricReaders.push(new PrometheusExporter({
      host: getStringFromEnv("OTEL_EXPORTER_PROMETHEUS_HOST"),
      port: getNumberFromEnv("OTEL_EXPORTER_PROMETHEUS_PORT")
    }));
    else diag.warn(`Unsupported OTEL_METRICS_EXPORTER value: "${exporter}". Supported values are: otlp, console, prometheus, none.`);
  });
  return metricReaders;
}
function getLoggerProviderConfigFromEnv() {
  return { logRecordLimits: {
    attributeCountLimit: getNonNegativeNumberFromEnv("OTEL_LOGRECORD_ATTRIBUTE_COUNT_LIMIT") ?? getNonNegativeNumberFromEnv("OTEL_ATTRIBUTE_COUNT_LIMIT"),
    attributeValueLengthLimit: getNonNegativeNumberFromEnv("OTEL_LOGRECORD_ATTRIBUTE_VALUE_LENGTH_LIMIT") ?? getNonNegativeNumberFromEnv("OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT")
  } };
}
function getBatchLogRecordProcessorConfigFromEnv() {
  return {
    maxQueueSize: getNonNegativeNumberFromEnv("OTEL_BLRP_MAX_QUEUE_SIZE"),
    scheduledDelayMillis: getNonNegativeNumberFromEnv("OTEL_BLRP_SCHEDULE_DELAY"),
    exportTimeoutMillis: getNonNegativeNumberFromEnv("OTEL_BLRP_EXPORT_TIMEOUT"),
    maxExportBatchSize: getNonNegativeNumberFromEnv("OTEL_BLRP_MAX_EXPORT_BATCH_SIZE")
  };
}
function getBatchLogRecordProcessorFromEnv(exporter, selfObsMeterProvider) {
  return new BatchLogRecordProcessor({
    exporter,
    selfObsMeterProvider,
    ...getBatchLogRecordProcessorConfigFromEnv()
  });
}

// ../../node_modules/.pnpm/@opentelemetry+exporter-logs-otlp-http@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-logs-otlp-http/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_LOG_EXPORTER = "otlp_http_log_exporter";

// ../../node_modules/.pnpm/@opentelemetry+exporter-logs-otlp-http@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-logs-otlp-http/dist/platform/node/OTLPLogExporter.mjs
var OTLPLogExporter = class extends OTLPExporterBase {
  constructor(config = {}) {
    super(createOtlpHttpExportDelegate(convertLegacyHttpOptions(config, "LOGS", "v1/logs", { "Content-Type": "application/json" }), JsonLogsSerializer, OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_LOG_EXPORTER, LogsExporterMetricsHelper, config.selfObsMeterProvider));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-logs-otlp-grpc@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-logs-otlp-grpc/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_OTLP_GRPC_LOG_EXPORTER = "otlp_grpc_log_exporter";

// ../../node_modules/.pnpm/@opentelemetry+exporter-logs-otlp-grpc@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-logs-otlp-grpc/dist/OTLPLogExporter.mjs
var OTLPLogExporter2 = class extends OTLPExporterBase {
  constructor(config = {}) {
    super(createOtlpGrpcExportDelegate(convertLegacyOtlpGrpcOptions(config, "LOGS"), ProtobufLogsSerializer, OTEL_COMPONENT_TYPE_VALUE_OTLP_GRPC_LOG_EXPORTER, LogsExporterMetricsHelper, config.selfObsMeterProvider, "LogsExportService", "/opentelemetry.proto.collector.logs.v1.LogsService/Export"));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+exporter-logs-otlp-proto@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-logs-otlp-proto/dist/semconv.mjs
var OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_LOG_EXPORTER2 = "otlp_http_log_exporter";

// ../../node_modules/.pnpm/@opentelemetry+exporter-logs-otlp-proto@0.301.2_@opentelemetry+api@1.10.0/node_modules/@opentelemetry/exporter-logs-otlp-proto/dist/platform/node/OTLPLogExporter.mjs
var OTLPLogExporter3 = class extends OTLPExporterBase {
  constructor(config = {}) {
    super(createOtlpHttpExportDelegate(convertLegacyHttpOptions(config, "LOGS", "v1/logs", { "Content-Type": "application/x-protobuf" }), ProtobufLogsSerializer, OTEL_COMPONENT_TYPE_VALUE_OTLP_HTTP_LOG_EXPORTER2, LogsExporterMetricsHelper, config.selfObsMeterProvider));
  }
};

// ../../node_modules/.pnpm/@opentelemetry+sdk-node@0.301.2_@opentelemetry+api@1.10.0_supports-color@8.1.1/node_modules/@opentelemetry/sdk-node/dist/create-from-env.mjs
var DEFAULT_RATIO = 1;
function createSamplerFromEnv() {
  const samplerName = getStringFromEnv("OTEL_TRACES_SAMPLER");
  if (samplerName === void 0) return;
  switch (samplerName) {
    case "always_on":
      return new AlwaysOnSampler();
    case "always_off":
      return new AlwaysOffSampler();
    case "parentbased_always_on":
      return new ParentBasedSampler({ root: new AlwaysOnSampler() });
    case "parentbased_always_off":
      return new ParentBasedSampler({ root: new AlwaysOffSampler() });
    case "traceidratio":
      return new TraceIdRatioBasedSampler(getSamplerRatioFromEnv());
    case "parentbased_traceidratio":
      return new ParentBasedSampler({ root: new TraceIdRatioBasedSampler(getSamplerRatioFromEnv()) });
    default:
      diag.error(`unknown OTEL_TRACES_SAMPLER value "${samplerName}", using default`);
      return;
  }
}
function getSamplerRatioFromEnv() {
  const ratio = getNumberFromEnv("OTEL_TRACES_SAMPLER_ARG");
  if (ratio == null) {
    diag.error(`OTEL_TRACES_SAMPLER_ARG is blank, defaulting to ${DEFAULT_RATIO}.`);
    return DEFAULT_RATIO;
  }
  if (ratio < 0 || ratio > 1) {
    diag.error(`OTEL_TRACES_SAMPLER_ARG=${ratio} was given, but it is out of range ([0..1]), defaulting to ${DEFAULT_RATIO}.`);
    return DEFAULT_RATIO;
  }
  return ratio;
}
function createSpanLimitsFromEnv() {
  return {
    attributeCountLimit: getNumberFromEnv("OTEL_SPAN_ATTRIBUTE_COUNT_LIMIT") ?? getNumberFromEnv("OTEL_ATTRIBUTE_COUNT_LIMIT"),
    attributeValueLengthLimit: getNumberFromEnv("OTEL_SPAN_ATTRIBUTE_VALUE_LENGTH_LIMIT") ?? getNumberFromEnv("OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT"),
    eventCountLimit: getNumberFromEnv("OTEL_SPAN_EVENT_COUNT_LIMIT"),
    linkCountLimit: getNumberFromEnv("OTEL_SPAN_LINK_COUNT_LIMIT"),
    attributePerEventCountLimit: getNumberFromEnv("OTEL_EVENT_ATTRIBUTE_COUNT_LIMIT") ?? getNumberFromEnv("OTEL_SPAN_ATTRIBUTE_PER_EVENT_COUNT_LIMIT"),
    attributePerLinkCountLimit: getNumberFromEnv("OTEL_LINK_ATTRIBUTE_COUNT_LIMIT") ?? getNumberFromEnv("OTEL_SPAN_ATTRIBUTE_PER_LINK_COUNT_LIMIT")
  };
}
function createBatchSpanProcessorFromEnv(exporter, selfObsMeterProvider) {
  return new BatchSpanProcessor({
    exporter,
    selfObsMeterProvider,
    maxQueueSize: getNonNegativeNumberFromEnv("OTEL_BSP_MAX_QUEUE_SIZE"),
    scheduledDelayMillis: getNonNegativeNumberFromEnv("OTEL_BSP_SCHEDULE_DELAY"),
    exportTimeoutMillis: getNonNegativeNumberFromEnv("OTEL_BSP_EXPORT_TIMEOUT"),
    maxExportBatchSize: getNonNegativeNumberFromEnv("OTEL_BSP_MAX_EXPORT_BATCH_SIZE")
  });
}

// ../../node_modules/.pnpm/@opentelemetry+instrumentation@0.301.2_@opentelemetry+api@1.10.0_supports-color@8.1.1/node_modules/@opentelemetry/instrumentation/dist/autoLoaderUtils.mjs
function enableInstrumentations(instrumentations, tracerProvider, meterProvider, loggerProvider) {
  for (let i = 0, j = instrumentations.length; i < j; i++) {
    const instrumentation = instrumentations[i];
    if (tracerProvider) instrumentation.setTracerProvider(tracerProvider);
    if (meterProvider) instrumentation.setMeterProvider(meterProvider);
    if (loggerProvider && instrumentation.setLoggerProvider) instrumentation.setLoggerProvider(loggerProvider);
    if (!instrumentation.getConfig().enabled) instrumentation.enable();
  }
}
function disableInstrumentations(instrumentations) {
  instrumentations.forEach((instrumentation) => instrumentation.disable());
}

// ../../node_modules/.pnpm/@opentelemetry+instrumentation@0.301.2_@opentelemetry+api@1.10.0_supports-color@8.1.1/node_modules/@opentelemetry/instrumentation/dist/autoLoader.mjs
function registerInstrumentations(options) {
  const tracerProvider = options.tracerProvider || trace.getTracerProvider();
  const meterProvider = options.meterProvider || metrics.getMeterProvider();
  const loggerProvider = options.loggerProvider || logs.getLoggerProvider();
  const instrumentations = options.instrumentations?.flat() ?? [];
  enableInstrumentations(instrumentations, tracerProvider, meterProvider, loggerProvider);
  return () => {
    disableInstrumentations(instrumentations);
  };
}

// ../../node_modules/.pnpm/@opentelemetry+sdk-node@0.301.2_@opentelemetry+api@1.10.0_supports-color@8.1.1/node_modules/@opentelemetry/sdk-node/dist/sdk.mjs
var NodeSDK = class {
  _loggerProviderConfig;
  _meterProviderConfig;
  _instrumentations;
  _resource;
  _resourceDetectors;
  _autoDetectResources;
  _tracerProvider;
  _loggerProvider;
  _meterProvider;
  _serviceName;
  _configuration;
  _disabled;
  /**
  * Create a new NodeJS SDK instance
  */
  constructor(configuration = {}) {
    if (getBooleanFromEnv("OTEL_SDK_DISABLED")) this._disabled = true;
    const logLevel = getStringFromEnv("OTEL_LOG_LEVEL");
    if (logLevel != null) diag.setLogger(new DiagConsoleLogger(), { logLevel: diagLogLevelFromString(logLevel) });
    this._configuration = configuration;
    this._resource = configuration.resource ?? defaultResource();
    this._autoDetectResources = configuration.autoDetectResources ?? true;
    if (!this._autoDetectResources) this._resourceDetectors = [];
    else if (configuration.resourceDetectors != null) this._resourceDetectors = configuration.resourceDetectors;
    else if (getStringFromEnv("OTEL_NODE_RESOURCE_DETECTORS")) this._resourceDetectors = getResourceDetectorsFromEnv();
    else this._resourceDetectors = [
      serviceInstanceIdDetector,
      processDetector,
      hostDetector,
      osDetector,
      envDetector
    ];
    this._serviceName = configuration.serviceName;
    if (configuration.logRecordProcessors) this._loggerProviderConfig = { logRecordProcessors: configuration.logRecordProcessors };
    if (configuration.metricReaders) this._meterProviderConfig = {
      readers: configuration.metricReaders,
      views: configuration.views
    };
    else this._meterProviderConfig = {
      readers: getMetricReadersFromEnv(),
      views: configuration.views
    };
    this._instrumentations = configuration.instrumentations?.flat() ?? [];
  }
  /**
  * Call this method to construct SDK components and register them with the OpenTelemetry API.
  */
  start() {
    if (this._disabled) return;
    registerInstrumentations({ instrumentations: this._instrumentations });
    setupContextManager(this._configuration?.contextManager);
    setupPropagator(this._configuration?.textMapPropagator === null ? null : this._configuration?.textMapPropagator ?? getPropagatorFromEnv());
    if (this._autoDetectResources) {
      const internalConfig = { detectors: this._resourceDetectors };
      this._resource = this._resource.merge(detectResources(internalConfig));
    }
    this._resource = this._serviceName === void 0 ? this._resource : this._resource.merge(resourceFromAttributes({ [ATTR_SERVICE_NAME]: this._serviceName }));
    const sdkMetricsEnabled = getBooleanFromEnv("OTEL_NODE_EXPERIMENTAL_SDK_METRICS");
    if (this._meterProviderConfig?.readers && this._meterProviderConfig.readers.length > 0) {
      const meterProvider = new MeterProvider$1({
        resource: this._resource,
        views: this._meterProviderConfig?.views ?? [],
        readers: this._meterProviderConfig.readers,
        sdkMetricsEnabled
      });
      this._meterProvider = meterProvider;
      metrics.setGlobalMeterProvider(meterProvider);
      for (const instrumentation of this._instrumentations) instrumentation.setMeterProvider(metrics.getMeterProvider());
    }
    let spanProcessors;
    if (this._configuration?.spanProcessors) spanProcessors = this._configuration.spanProcessors;
    else if (this._configuration?.traceExporter) spanProcessors = [createBatchSpanProcessorFromEnv(this._configuration.traceExporter, sdkMetricsEnabled ? this._meterProvider : void 0)];
    else spanProcessors = getSpanProcessorsFromEnv(sdkMetricsEnabled ? this._meterProvider : void 0);
    if (spanProcessors.length > 0) {
      this._tracerProvider = new TracerProvider$1({
        sampler: this._configuration?.sampler ?? createSamplerFromEnv(),
        spanLimits: {
          ...createSpanLimitsFromEnv(),
          ...this._configuration?.spanLimits
        },
        resource: this._resource,
        meterProvider: sdkMetricsEnabled ? this._meterProvider : void 0,
        idGenerator: this._configuration?.idGenerator,
        spanProcessors
      });
      trace.setGlobalTracerProvider(this._tracerProvider);
    }
    if (!this._loggerProviderConfig) this.configureLoggerProviderFromEnv(sdkMetricsEnabled ? this._meterProvider : void 0);
    if (this._loggerProviderConfig) {
      const loggerProvider = new LoggerProvider$1({
        ...getLoggerProviderConfigFromEnv(),
        resource: this._resource,
        processors: this._loggerProviderConfig.logRecordProcessors,
        meterProvider: sdkMetricsEnabled ? this._meterProvider : void 0
      });
      this._loggerProvider = loggerProvider;
      logs.setGlobalLoggerProvider(loggerProvider);
    }
  }
  shutdown() {
    const promises = [];
    if (this._tracerProvider) promises.push(this._tracerProvider.shutdown());
    if (this._loggerProvider) promises.push(this._loggerProvider.shutdown());
    if (this._meterProvider) promises.push(this._meterProvider.shutdown());
    return Promise.all(promises).then(() => {
    });
  }
  configureLoggerProviderFromEnv(meterProvider) {
    const enabledExporters = Array.from(new Set(getStringListFromEnv("OTEL_LOGS_EXPORTER") ?? []));
    if (enabledExporters.length === 0) {
      diag.debug("OTEL_LOGS_EXPORTER is empty. Using default otlp exporter.");
      enabledExporters.push("otlp");
    }
    if (enabledExporters.includes("none")) {
      diag.info('OTEL_LOGS_EXPORTER contains "none". Logger provider will not be initialized.');
      return;
    }
    const exporters = [];
    enabledExporters.forEach((exporter) => {
      if (exporter === "otlp") {
        const protocol = (getStringFromEnv("OTEL_EXPORTER_OTLP_LOGS_PROTOCOL") ?? getStringFromEnv("OTEL_EXPORTER_OTLP_PROTOCOL"))?.trim() || "http/protobuf";
        switch (protocol) {
          case "grpc":
            exporters.push(new OTLPLogExporter2());
            break;
          case "http/json":
            exporters.push(new OTLPLogExporter());
            break;
          case "http/protobuf":
            exporters.push(new OTLPLogExporter3());
            break;
          default:
            diag.warn(`Unsupported OTLP logs protocol: "${protocol}". Using http/protobuf.`);
            exporters.push(new OTLPLogExporter3());
        }
      } else if (exporter === "console") exporters.push(new ConsoleLogRecordExporter());
      else diag.warn(`Unsupported OTEL_LOGS_EXPORTER value: "${exporter}". Supported values are: otlp, console, none.`);
    });
    if (exporters.length > 0) this._loggerProviderConfig = { logRecordProcessors: exporters.map((exporter) => {
      if (exporter instanceof ConsoleLogRecordExporter) return new SimpleLogRecordProcessor({
        exporter,
        selfObsMeterProvider: meterProvider
      });
      else return getBatchLogRecordProcessorFromEnv(exporter, meterProvider);
    }) };
  }
};

// ../telemetry/dist/tracer.js
import { readFileSync as readFileSync3 } from "node:fs";
import { dirname, join } from "node:path";

// ../telemetry/dist/span-engine.js
var SpanEngine = class {
  activeSpans = /* @__PURE__ */ new Map();
  listeners = [];
  mappings;
  tracer;
  constructor(tracer, mappings) {
    this.tracer = tracer;
    this.mappings = mappings;
  }
  /**
   * End a span by key and remove it from the registry.
   * Used by the tracer to close externally-managed spans (e.g. turbo root).
   */
  endSpan(key) {
    const span = this.activeSpans.get(key);
    if (span) {
      span.end();
      this.activeSpans.delete(key);
    }
  }
  /**
   * Register an externally-created span in the active registry.
   * This allows parent resolution to find it by key.
   */
  registerSpan(key, span) {
    this.activeSpans.set(key, span);
  }
  /**
   * Subscribe to all mapped events on the given buses.
   */
  subscribe(buses) {
    for (const mapping of this.mappings) {
      const emitter = buses[mapping.bus];
      if (!emitter)
        continue;
      const startFn = (evt) => this.onStartEvent(mapping, evt);
      const endFn = (evt) => this.onEndEvent(mapping, evt);
      emitter.on(mapping.start, startFn);
      emitter.on(mapping.end, endFn);
      this.listeners.push({ emitter, event: mapping.start, fn: startFn }, { emitter, event: mapping.end, fn: endFn });
    }
  }
  /**
   * Unsubscribe all listeners from their respective buses.
   */
  unsubscribe() {
    for (const { emitter, event, fn } of this.listeners) {
      emitter.removeListener(event, fn);
    }
    this.listeners.length = 0;
  }
  onEndEvent(mapping, evt) {
    const key = mapping.spanKey(evt);
    const span = this.activeSpans.get(key);
    if (!span)
      return;
    if (mapping.endAttributes) {
      const attrs = mapping.endAttributes(evt);
      for (const [attrKey, value] of Object.entries(attrs)) {
        span.setAttribute(attrKey, value);
      }
    }
    if (evt.success === false) {
      const errorMessage = typeof evt.error === "string" ? evt.error : void 0;
      span.setStatus({ code: SpanStatusCode.ERROR, message: errorMessage });
      if (evt.error instanceof Error) {
        span.recordException(evt.error);
      } else if (errorMessage) {
        span.recordException(new Error(errorMessage));
      }
    }
    span.end();
    this.activeSpans.delete(key);
  }
  onStartEvent(mapping, evt) {
    const key = mapping.spanKey(evt);
    let parentCtx = context.active();
    if (mapping.parentKey) {
      const parentKey = mapping.parentKey(evt);
      if (parentKey) {
        const parentSpan = this.activeSpans.get(parentKey);
        if (parentSpan) {
          parentCtx = trace.setSpan(context.active(), parentSpan);
        }
      }
    }
    const span = this.tracer.startSpan(mapping.name, void 0, parentCtx);
    if (mapping.startAttributes) {
      const attrs = mapping.startAttributes(evt);
      for (const [attrKey, value] of Object.entries(attrs)) {
        span.setAttribute(attrKey, value);
      }
    }
    this.activeSpans.set(key, span);
  }
};

// ../telemetry/dist/span-map.js
var defaultSpanMappings = [
  {
    bus: "orchestration",
    end: "complete",
    endAttributes: (evt) => ({
      "sfpm.orchestration.total_duration_ms": evt.totalDuration
    }),
    name: "sfpm.orchestration",
    spanKey: () => "orchestration",
    start: "start",
    startAttributes(evt) {
      const attrs = {
        "sfpm.orchestration.id": evt.orchestrationId,
        "sfpm.orchestration.include_dependencies": evt.includeDependencies,
        "sfpm.orchestration.total_levels": evt.totalLevels,
        "sfpm.orchestration.total_packages": evt.totalPackages
      };
      const turboRunId = process.env.TURBO_RUN_ID;
      if (turboRunId) {
        attrs["turbo.run_id"] = turboRunId;
      }
      return attrs;
    }
  },
  {
    bus: "build",
    end: "complete",
    endAttributes: (evt) => ({
      "sfpm.build.skipped": evt.skipped ?? false,
      "sfpm.build.success": evt.success
    }),
    name: "sfpm.build",
    parentKey: () => "orchestration",
    spanKey: (evt) => `build:${evt.packageName}`,
    start: "start",
    startAttributes(evt) {
      const attrs = {
        "sfpm.package.name": evt.packageName,
        "sfpm.package.type": evt.packageType
      };
      const turboRunId = process.env.TURBO_RUN_ID;
      if (turboRunId) {
        attrs["turbo.run_id"] = turboRunId;
      }
      const turboHash = process.env.TURBO_HASH;
      if (turboHash) {
        attrs["turbo.hash"] = turboHash;
      }
      return attrs;
    }
  },
  {
    bus: "install",
    end: "complete",
    endAttributes: (evt) => ({
      "sfpm.install.success": evt.success
    }),
    name: "sfpm.install",
    parentKey: () => "orchestration",
    spanKey: (evt) => `install:${evt.packageName}`,
    start: "start",
    startAttributes(evt) {
      const attrs = {
        "sfpm.package.name": evt.packageName
      };
      const turboRunId = process.env.TURBO_RUN_ID;
      if (turboRunId) {
        attrs["turbo.run_id"] = turboRunId;
      }
      const turboHash = process.env.TURBO_HASH;
      if (turboHash) {
        attrs["turbo.hash"] = turboHash;
      }
      return attrs;
    }
  }
];

// ../telemetry/dist/tracer.js
function detectServiceVersion() {
  let dir = process.cwd();
  const root = dirname(dir);
  while (dir !== root) {
    try {
      const raw = readFileSync3(join(dir, "package.json"), "utf8");
      const pkg = JSON.parse(raw);
      if (pkg.version)
        return pkg.version;
    } catch {
    }
    dir = dirname(dir);
  }
  return void 0;
}
var noopTracer = {
  async shutdown() {
  },
  subscribe() {
  }
};
function createTracer(options) {
  if (!process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    return noopTracer;
  }
  const version = detectServiceVersion();
  const resource = resourceFromAttributes({
    [ATTR_SERVICE_NAME]: options.serviceName,
    ...version ? { [ATTR_SERVICE_VERSION]: version } : {}
  });
  const sdk = new NodeSDK({
    resource,
    traceExporter: new OTLPTraceExporter()
  });
  sdk.start();
  const otelTracer = trace.getTracer(options.serviceName, version);
  const engine = new SpanEngine(otelTracer, options.mappings ?? defaultSpanMappings);
  let subscribed = false;
  let hasTurboSpan = false;
  return {
    async shutdown() {
      if (hasTurboSpan) {
        engine.endSpan("orchestration");
        hasTurboSpan = false;
      }
      if (subscribed) {
        engine.unsubscribe();
        subscribed = false;
      }
      await sdk.shutdown();
    },
    subscribe(buses) {
      engine.subscribe(buses);
      subscribed = true;
      const turboRunId = process.env.TURBO_RUN_ID;
      if (turboRunId) {
        const rootSpan = otelTracer.startSpan("sfpm.orchestration");
        rootSpan.setAttribute("sfpm.orchestration.mode", "turbo");
        rootSpan.setAttribute("turbo.run_id", turboRunId);
        const turboHash = process.env.TURBO_HASH;
        if (turboHash) {
          rootSpan.setAttribute("turbo.hash", turboHash);
        }
        engine.registerSpan("orchestration", rootSpan);
        hasTurboSpan = true;
      }
    }
  };
}

export {
  createTracer
};
