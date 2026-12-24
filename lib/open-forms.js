/**
 * OpenSuite — OpenForms Standalone Script Bundle
 * Zero runtime dependencies, auto-registering custom element.
 * Generated for direct <script src="..."> browser inclusion and CommonJS/AMD.
 */
(function (root, factory) {
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else {
    var exports = factory();
    root.OpenForms = exports.OpenForms;
    root.OpenFormsCore = exports.OpenFormsCore;
    root.OpenFormsElement = exports.OpenFormsElement;
  }
}(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

// --- src/forms/validation.js ---

/**
 * OpenForms Validation Engine
 * Zero-dependency field validation schema supporting required, email, phone,
 * numeric bounds, string lengths, custom regex patterns, and custom validator functions.
 */

// RFC 5322 standard simplified email regex
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

// International & standard telephone numbers (7 to 25 chars, digits, optional leading +, spaces/dashes/parens/dots)
const PHONE_REGEX = /^\+?[0-9\s\-().]{7,25}$/;

// Standard web URL regex
const URL_REGEX = /^https?:\/\/[a-zA-Z0-9\-._~:/?#[\]@!$&'()*+,;=]+$/i;

/**
 * Validates a single value against a specific rule set.
 * @param {*} value - The input value to test
 * @param {Object} rules - Rules configuration object
 * @param {Object} [formData={}] - Entire form data context for cross-field validation
 * @returns {{ valid: boolean, error: string | null }}
 */
function validateValue(value, rules = {}, formData = {}) {
  if (!rules || typeof rules !== 'object') {
    return { valid: true, error: null };
  }

  const isValueEmpty =
    value === null ||
    value === undefined ||
    (typeof value === 'string' && value.trim() === '') ||
    (Array.isArray(value) && value.length === 0) ||
    (typeof value === 'boolean' && value === false);

  // 1. Required Check
  if (rules.required) {
    if (isValueEmpty) {
      const msg = typeof rules.required === 'string'
        ? rules.required
        : rules.requiredMessage || rules.message || 'This field is required.';
      return { valid: false, error: msg };
    }
  }

  // If not required and value is empty, skip remaining format checks
  if (isValueEmpty) {
    return { valid: true, error: null };
  }

  const strVal = String(value).trim();

  // 2. Email Validation
  if (rules.email) {
    if (!EMAIL_REGEX.test(strVal)) {
      const msg = typeof rules.email === 'string'
        ? rules.email
        : rules.emailMessage || 'Please enter a valid email address.';
      return { valid: false, error: msg };
    }
  }

  // 3. Phone Validation
  if (rules.phone) {
    if (!PHONE_REGEX.test(strVal)) {
      const msg = typeof rules.phone === 'string'
        ? rules.phone
        : rules.phoneMessage || 'Please enter a valid phone number.';
      return { valid: false, error: msg };
    }
  }

  // 4. URL Validation
  if (rules.url) {
    if (!URL_REGEX.test(strVal)) {
      const msg = typeof rules.url === 'string'
        ? rules.url
        : rules.urlMessage || 'Please enter a valid URL (e.g. https://example.com).';
      return { valid: false, error: msg };
    }
  }

  // 5. Number Check
  if (rules.number || rules.min !== undefined || rules.max !== undefined) {
    const num = Number(strVal);
    if (isNaN(num)) {
      return { valid: false, error: 'Please enter a valid number.' };
    }

    if (rules.min !== undefined && num < rules.min) {
      const msg = rules.minMessage || `Value must be at least ${rules.min}.`;
      return { valid: false, error: msg };
    }

    if (rules.max !== undefined && num > rules.max) {
      const msg = rules.maxMessage || `Value must be at most ${rules.max}.`;
      return { valid: false, error: msg };
    }
  }

  // 6. String Length Checks
  if (rules.minLength !== undefined && strVal.length < rules.minLength) {
    const msg = rules.minLengthMessage || `Must be at least ${rules.minLength} characters.`;
    return { valid: false, error: msg };
  }

  if (rules.maxLength !== undefined && strVal.length > rules.maxLength) {
    const msg = rules.maxLengthMessage || `Must not exceed ${rules.maxLength} characters.`;
    return { valid: false, error: msg };
  }

  // 7. Custom Pattern / Regex
  if (rules.pattern || rules.regex) {
    const pattern = rules.pattern || rules.regex;
    const re = typeof pattern === 'string' ? new RegExp(pattern) : pattern;
    if (!re.test(strVal)) {
      const msg = rules.patternMessage || rules.regexMessage || 'Input format is invalid.';
      return { valid: false, error: msg };
    }
  }

  // 8. Custom Validator Function
  if (typeof rules.custom === 'function') {
    const result = rules.custom(value, formData);
    if (result !== true) {
      const msg = typeof result === 'string' ? result : (rules.customMessage || 'Validation failed.');
      return { valid: false, error: msg };
    }
  }

  return { valid: true, error: null };
}

/**
 * Validates a map of form data against field configurations.
 * @param {Object} formData - Key-value pair of form inputs
 * @param {Array<Object>} fieldConfigs - Array of field objects with id and validation rules
 * @returns {{ valid: boolean, errors: Object<string, string> }}
 */
function validateForm(formData = {}, fieldConfigs = []) {
  const errors = {};
  let valid = true;

  for (const field of fieldConfigs) {
    const fieldId = field.id || field.name;
    if (!fieldId) continue;

    // Collect rules from field properties
    const rules = {
      required: field.required,
      requiredMessage: field.requiredMessage,
      email: field.type === 'email' || field.email,
      phone: field.type === 'tel' || field.phone,
      url: field.type === 'url' || field.url,
      number: field.type === 'number' || field.number,
      min: field.min,
      max: field.max,
      minLength: field.minLength || field.minlength,
      maxLength: field.maxLength || field.maxlength,
      pattern: field.pattern,
      custom: field.custom,
      message: field.errorMessage,
      ...(field.rules || {})
    };

    const value = formData[fieldId];
    const result = validateValue(value, rules, formData);

    if (!result.valid && result.error) {
      errors[fieldId] = result.error;
      valid = false;
    }
  }

  return { valid, errors };
}

// --- src/forms/submission.js ---

/**
 * OpenForms Dual-Mode Submission & WhatsApp Routing
 * Netlify Forms URL-encoded serializer with bot-field honeypot,
 * Webhook JSON POST serializer, and WhatsApp message router.
 */

/**
 * Sanitizes international phone numbers into continuous digits.
 * @param {string} phone
 * @returns {string}
 */
function sanitizePhone(phone) {
  if (!phone) return '';
  return String(phone).replace(/[^\d]/g, '');
}

/**
 * Serializes form data for Netlify Forms standard URL-encoded submission.
 * Automatically injects 'form-name' and empty honeypot 'bot-field'.
 * @param {Object} formData - Plain key-value object
 * @param {Object} [options={}]
 * @param {string} [options.formName='open-forms']
 * @param {string} [options.botField='bot-field']
 * @returns {URLSearchParams}
 */
function serializeNetlify(formData = {}, options = {}) {
  const { formName = 'open-forms', botField = 'bot-field' } = options;
  const params = new URLSearchParams();

  params.append('form-name', formName);
  params.append(botField, ''); // Honeypot field must remain empty

  for (const [key, value] of Object.entries(formData)) {
    if (value === null || value === undefined) continue;

    if (typeof value === 'object') {
      params.append(key, JSON.stringify(value));
    } else {
      params.append(key, String(value));
    }
  }

  return params;
}

/**
 * Serializes form data for standard Webhook JSON payload.
 * @param {Object} formData
 * @param {Object} [metadata={}]
 * @returns {Object} Structured JSON payload
 */
function serializeWebhook(formData = {}, metadata = {}) {
  return {
    formName: metadata.formName || 'open-forms',
    timestamp: new Date().toISOString(),
    data: { ...formData },
    metadata: {
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Node.js',
      referrer: typeof document !== 'undefined' ? document.referrer : '',
      ...metadata
    }
  };
}

/**
 * Serializes form data into a formatted WhatsApp inquiry deep link.
 * @param {Object} formData
 * @param {string} phone - Target WhatsApp recipient phone number
 * @param {string} [formTitle='Form Inquiry']
 * @returns {string} wa.me URL
 */
function serializeWhatsApp(formData = {}, phone = '', formTitle = 'Form Inquiry') {
  const cleanPhone = sanitizePhone(phone);
  const lines = [`*New Submission: ${formTitle}*`];

  for (const [key, value] of Object.entries(formData)) {
    if (value === null || value === undefined || value === '') continue;

    let displayVal = value;
    if (typeof value === 'object' && value.name && value.size) {
      // File metadata
      displayVal = `[File: ${value.name} (${Math.round(value.size / 1024)} KB)]`;
    } else if (typeof value === 'object') {
      displayVal = JSON.stringify(value);
    }

    // Capitalize field name for presentation
    const formattedKey = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();

    lines.push(`• *${formattedKey}*: ${displayVal}`);
  }

  const message = lines.join('\n');
  const encoded = encodeURIComponent(message);

  if (cleanPhone) {
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}

/**
 * Submits form data to Netlify Forms endpoint.
 * @param {string} [endpoint='/']
 * @param {URLSearchParams} serializedParams
 * @returns {Promise<{ success: boolean, status: number, data?: any, error?: string }>}
 */
async function submitNetlify(endpoint = '/', serializedParams) {
  if (typeof fetch === 'undefined') {
    return { success: false, status: 0, error: 'fetch is not defined in this runtime' };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: serializedParams.toString()
    });

    const isSuccess = response.ok || response.status === 200 || response.status === 204;
    return {
      success: isSuccess,
      status: response.status,
      data: response.statusText
    };
  } catch (err) {
    return {
      success: false,
      status: 0,
      error: err.message || 'Netlify submission failed'
    };
  }
}

/**
 * Submits form data to a REST webhook endpoint.
 * @param {string} endpoint
 * @param {Object} payload
 * @returns {Promise<{ success: boolean, status: number, data?: any, error?: string }>}
 */
async function submitWebhook(endpoint, payload) {
  if (!endpoint) {
    return { success: false, status: 0, error: 'Endpoint URL is required' };
  }
  if (typeof fetch === 'undefined') {
    return { success: false, status: 0, error: 'fetch is not defined in this runtime' };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    let resData = null;
    const contentType = response.headers ? response.headers.get('content-type') : '';
    if (contentType && contentType.includes('application/json')) {
      resData = await response.json();
    } else {
      resData = await response.text();
    }

    return {
      success: response.ok,
      status: response.status,
      data: resData
    };
  } catch (err) {
    return {
      success: false,
      status: 0,
      error: err.message || 'Webhook submission failed'
    };
  }
}

// --- src/forms/core.js ---

/**
 * OpenForms Core Engine (Headless)
 * Multi-step wizard state machine with reactive condition branching,
 * step skipping, progress tracking, file handling simulation, and validation.
 * Zero DOM dependencies. 100% Node.js & browser portable.
 */




/**
 * Evaluates dynamic conditional branching rules against current form data.
 * Supports showIf / skipIf with equals, notEquals, contains, in, greaterThan, isNotEmpty, etc.
 * @param {Object} condition - Rule or compound rule
 * @param {Object} formData - Current form values
 * @returns {boolean}
 */
function evaluateCondition(condition, formData = {}) {
  if (!condition || typeof condition !== 'object') {
    return true; // No condition means always show / proceed
  }

  // Compound: ALL (Logical AND)
  if (Array.isArray(condition.all)) {
    return condition.all.every(c => evaluateCondition(c, formData));
  }

  // Compound: ANY (Logical OR)
  if (Array.isArray(condition.any)) {
    return condition.any.some(c => evaluateCondition(c, formData));
  }

  const { field, operator = 'equals', value: targetValue } = condition;
  if (!field) return true;

  const actualValue = formData[field];

  switch (operator.toLowerCase()) {
    case 'equals':
    case 'eq':
    case '==':
      return actualValue === targetValue || String(actualValue) === String(targetValue);

    case 'notequals':
    case 'neq':
    case '!=':
      return actualValue !== targetValue && String(actualValue) !== String(targetValue);

    case 'contains':
      if (Array.isArray(actualValue)) {
        return actualValue.includes(targetValue);
      }
      if (typeof actualValue === 'string') {
        return actualValue.toLowerCase().includes(String(targetValue).toLowerCase());
      }
      return false;

    case 'notcontains':
      if (Array.isArray(actualValue)) {
        return !actualValue.includes(targetValue);
      }
      if (typeof actualValue === 'string') {
        return !actualValue.toLowerCase().includes(String(targetValue).toLowerCase());
      }
      return true;

    case 'in':
      if (Array.isArray(targetValue)) {
        return targetValue.includes(actualValue) || targetValue.map(String).includes(String(actualValue));
      }
      return false;

    case 'notin':
      if (Array.isArray(targetValue)) {
        return !targetValue.includes(actualValue) && !targetValue.map(String).includes(String(actualValue));
      }
      return true;

    case 'greaterthan':
    case 'gt':
    case '>':
      return Number(actualValue) > Number(targetValue);

    case 'lessthan':
    case 'lt':
    case '<':
      return Number(actualValue) < Number(targetValue);

    case 'greaterthanorequal':
    case 'gte':
    case '>=':
      return Number(actualValue) >= Number(targetValue);

    case 'lessthanorequal':
    case 'lte':
    case '<=':
      return Number(actualValue) <= Number(targetValue);

    case 'isnotempty':
    case 'notempty':
      return (
        actualValue !== null &&
        actualValue !== undefined &&
        actualValue !== '' &&
        !(Array.isArray(actualValue) && actualValue.length === 0)
      );

    case 'isempty':
    case 'empty':
      return (
        actualValue === null ||
        actualValue === undefined ||
        actualValue === '' ||
        (Array.isArray(actualValue) && actualValue.length === 0)
      );

    default:
      return false;
  }
}

/**
 * Validates a file object against MIME types and maximum size.
 * @param {Object} file - File object or simulated { name, size, type }
 * @param {Object} options
 * @param {string} [options.accept] - e.g. 'image/*,application/pdf'
 * @param {number|string} [options.maxSize] - Max bytes or string e.g. '5MB'
 * @returns {{ valid: boolean, error?: string }}
 */
function validateFile(file, options = {}) {
  if (!file) return { valid: false, error: 'No file provided.' };

  const { accept, maxSize } = options;

  // 1. Size Check
  let maxBytes = typeof maxSize === 'number' ? maxSize : null;
  if (typeof maxSize === 'string') {
    const match = maxSize.match(/^(\d+(?:\.\d+)?)\s*(kb|mb|gb)?$/i);
    if (match) {
      const val = parseFloat(match[1]);
      const unit = (match[2] || 'b').toLowerCase();
      if (unit === 'kb') maxBytes = val * 1024;
      else if (unit === 'mb') maxBytes = val * 1024 * 1024;
      else if (unit === 'gb') maxBytes = val * 1024 * 1024 * 1024;
      else maxBytes = val;
    }
  }

  if (maxBytes !== null && file.size > maxBytes) {
    const formattedMax = (maxBytes / (1024 * 1024)).toFixed(1) + ' MB';
    return { valid: false, error: `File exceeds maximum allowed size of ${formattedMax}.` };
  }

  // 2. MIME / Extension Check
  if (accept) {
    const patterns = accept.split(',').map(s => s.trim().toLowerCase());
    const fileName = (file.name || '').toLowerCase();
    const fileType = (file.type || '').toLowerCase();

    const matches = patterns.some(pattern => {
      if (pattern.startsWith('.')) {
        return fileName.endsWith(pattern);
      }
      if (pattern.endsWith('/*')) {
        const prefix = pattern.slice(0, -2);
        return fileType.startsWith(prefix);
      }
      return fileType === pattern;
    });

    if (!matches) {
      return { valid: false, error: `File type not supported. Allowed: ${accept}` };
    }
  }

  return { valid: true };
}

/**
 * Simulates asynchronous file upload with progress notification and Base64 metadata.
 * @param {File|Object} file
 * @param {Function} [onProgress]
 * @returns {Promise<Object>}
 */
async function simulateFileUpload(file, onProgress) {
  let dataUrl = '';

  if (typeof FileReader !== 'undefined' && file instanceof Blob) {
    dataUrl = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  } else if (file && file.dataUrl) {
    dataUrl = file.dataUrl;
  } else {
    dataUrl = `data:${file.type || 'application/octet-stream'};base64,SIMULATED_ATTACHMENT_BYTES`;
  }

  // Simulate progress callback
  if (typeof onProgress === 'function') {
    onProgress(30);
    onProgress(70);
    onProgress(100);
  }

  return {
    name: file.name || 'attachment',
    size: file.size || 0,
    type: file.type || 'application/octet-stream',
    lastModified: file.lastModified || Date.now(),
    dataUrl,
    status: 'uploaded',
    progress: 100
  };
}

class OpenFormsCore {
  /**
   * @param {Object} [schema={}]
   * @param {string} [schema.id='form']
   * @param {string} [schema.title='Form']
   * @param {Array<Object>} [schema.steps=[]]
   * @param {Object} [schema.initialData={}]
   * @param {string} [schema.endpoint='']
   * @param {string} [schema.mode='webhook'] - 'netlify' | 'webhook' | 'whatsapp'
   * @param {string} [schema.whatsapp='']
   */
  constructor(schema = {}) {
    this.id = schema.id || 'open-forms';
    this.title = schema.title || 'Form Wizard';
    this.steps = [];
    this.formData = {};
    this.errors = {};
    this.currentStepIndex = 0;
    this.endpoint = schema.endpoint || '';
    this.mode = schema.mode || 'webhook';
    this.whatsapp = schema.whatsapp || '';
    this.botField = schema.botField || 'bot-field';
    this.history = [0];

    if (schema.steps) {
      this.setSteps(schema.steps);
    }
    if (schema.initialData) {
      this.setFormData(schema.initialData);
    }
  }

  setSteps(steps) {
    if (!Array.isArray(steps)) {
      throw new TypeError('Steps must be an array');
    }
    this.steps = steps.map((step, idx) => ({
      id: step.id || `step-${idx + 1}`,
      title: step.title || `Step ${idx + 1}`,
      description: step.description || '',
      showIf: step.showIf,
      skipIf: step.skipIf,
      fields: Array.isArray(step.fields) ? step.fields.map((f, fIdx) => ({
        id: f.id || f.name || `field-${fIdx + 1}`,
        name: f.name || f.id || `field-${fIdx + 1}`,
        type: f.type || 'text',
        label: f.label || f.name || `Field ${fIdx + 1}`,
        placeholder: f.placeholder || '',
        required: f.required || false,
        options: f.options || [],
        showIf: f.showIf,
        hideIf: f.hideIf,
        accept: f.accept,
        maxSize: f.maxSize,
        rules: f.rules || {},
        defaultValue: f.defaultValue !== undefined ? f.defaultValue : ''
      })) : []
    }));

    // Initialize default values for fields
    for (const step of this.steps) {
      for (const f of step.fields) {
        if (f.defaultValue !== undefined && this.formData[f.id] === undefined) {
          this.formData[f.id] = f.defaultValue;
        }
      }
    }

    // Align step index to first active step
    this._alignStepIndex();
  }

  setFormData(data = {}) {
    this.formData = { ...this.formData, ...data };
    this._alignStepIndex();
  }

  setFieldValue(fieldId, value) {
    this.formData[fieldId] = value;
    // Clear error on edit
    if (this.errors[fieldId]) {
      delete this.errors[fieldId];
    }
  }

  getFormData() {
    return { ...this.formData };
  }

  /**
   * Evaluates if a given step is currently active (not skipped or hidden).
   * @param {number|Object} stepOrIndex
   * @returns {boolean}
   */
  isStepActive(stepOrIndex) {
    const step = typeof stepOrIndex === 'number' ? this.steps[stepOrIndex] : stepOrIndex;
    if (!step) return false;

    // Check showIf condition
    if (step.showIf && !evaluateCondition(step.showIf, this.formData)) {
      return false;
    }

    // Check skipIf condition
    if (step.skipIf && evaluateCondition(step.skipIf, this.formData)) {
      return false;
    }

    return true;
  }

  /**
   * Returns all currently active steps with their original indices.
   * @returns {Array<{ index: number, step: Object }>}
   */
  getActiveSteps() {
    return this.steps
      .map((step, index) => ({ index, step }))
      .filter(({ step }) => this.isStepActive(step));
  }

  /**
   * Evaluates if a specific field is visible according to showIf / hideIf.
   * @param {Object} field
   * @returns {boolean}
   */
  isFieldVisible(field) {
    if (!field) return false;

    if (field.showIf && !evaluateCondition(field.showIf, this.formData)) {
      return false;
    }
    if (field.hideIf && evaluateCondition(field.hideIf, this.formData)) {
      return false;
    }
    return true;
  }

  getCurrentStep() {
    return this.steps[this.currentStepIndex] || null;
  }

  /**
   * Calculates progress indicators based on active steps.
   * @returns {{ currentStep: number, totalSteps: number, percentage: number }}
   */
  getProgress() {
    const active = this.getActiveSteps();
    const totalSteps = Math.max(active.length, 1);
    const activeIndex = active.findIndex(item => item.index === this.currentStepIndex);
    const currentStep = activeIndex >= 0 ? activeIndex + 1 : 1;
    const percentage = Math.round((currentStep / totalSteps) * 100);

    return {
      currentStep,
      totalSteps,
      percentage
    };
  }

  isFirstStep() {
    const active = this.getActiveSteps();
    if (active.length === 0) return true;
    return this.currentStepIndex === active[0].index;
  }

  isLastStep() {
    const active = this.getActiveSteps();
    if (active.length === 0) return true;
    return this.currentStepIndex === active[active.length - 1].index;
  }

  _alignStepIndex() {
    if (this.steps.length === 0) return;
    if (!this.isStepActive(this.currentStepIndex)) {
      const active = this.getActiveSteps();
      if (active.length > 0) {
        this.currentStepIndex = active[0].index;
      }
    }
  }

  /**
   * Validates a single field by ID.
   * @param {string} fieldId
   * @returns {{ valid: boolean, error: string | null }}
   */
  validateField(fieldId) {
    let targetField = null;
    for (const step of this.steps) {
      targetField = step.fields.find(f => f.id === fieldId);
      if (targetField) break;
    }

    if (!targetField || !this.isFieldVisible(targetField)) {
      return { valid: true, error: null };
    }

    const value = this.formData[fieldId];
    const result = validateValue(value, {
      required: targetField.required,
      ...(targetField.rules || {})
    }, this.formData);

    if (!result.valid && result.error) {
      this.errors[fieldId] = result.error;
    } else {
      delete this.errors[fieldId];
    }

    return result;
  }

  /**
   * Validates all visible fields in the current active step.
   * @returns {{ valid: boolean, errors: Object<string, string> }}
   */
  validateCurrentStep() {
    const currentStep = this.getCurrentStep();
    if (!currentStep) return { valid: true, errors: {} };

    const visibleFields = currentStep.fields.filter(f => this.isFieldVisible(f));
    const result = validateForm(this.formData, visibleFields);

    this.errors = { ...this.errors, ...result.errors };
    // Clear resolved errors for this step
    for (const f of visibleFields) {
      if (!result.errors[f.id]) {
        delete this.errors[f.id];
      }
    }

    return { valid: result.valid, errors: { ...result.errors } };
  }

  /**
   * Validates all visible fields across all active steps.
   * @returns {{ valid: boolean, errors: Object<string, string> }}
   */
  validateAll() {
    const activeSteps = this.getActiveSteps();
    const visibleFields = [];

    for (const { step } of activeSteps) {
      visibleFields.push(...step.fields.filter(f => this.isFieldVisible(f)));
    }

    const result = validateForm(this.formData, visibleFields);
    this.errors = { ...result.errors };
    return result;
  }

  /**
   * Advances wizard to the next active step if current step validates.
   * @returns {{ success: boolean, isLastStep: boolean, errors?: Object, stepIndex: number }}
   */
  nextStep() {
    const validation = this.validateCurrentStep();
    if (!validation.valid) {
      return {
        success: false,
        isLastStep: this.isLastStep(),
        errors: validation.errors,
        stepIndex: this.currentStepIndex
      };
    }

    if (this.isLastStep()) {
      return {
        success: true,
        isLastStep: true,
        stepIndex: this.currentStepIndex
      };
    }

    const active = this.getActiveSteps();
    const currentIdxInActive = active.findIndex(item => item.index === this.currentStepIndex);

    if (currentIdxInActive >= 0 && currentIdxInActive < active.length - 1) {
      this.currentStepIndex = active[currentIdxInActive + 1].index;
      this.history.push(this.currentStepIndex);
    }

    return {
      success: true,
      isLastStep: this.isLastStep(),
      stepIndex: this.currentStepIndex
    };
  }

  /**
   * Returns to the preceding step in history or prior active step.
   * @returns {{ success: boolean, stepIndex: number }}
   */
  prevStep() {
    if (this.isFirstStep()) {
      return { success: false, stepIndex: this.currentStepIndex };
    }

    if (this.history.length > 1) {
      this.history.pop();
      const prevIdx = this.history[this.history.length - 1];
      if (this.isStepActive(prevIdx)) {
        this.currentStepIndex = prevIdx;
        return { success: true, stepIndex: this.currentStepIndex };
      }
    }

    const active = this.getActiveSteps();
    const currentIdxInActive = active.findIndex(item => item.index === this.currentStepIndex);
    if (currentIdxInActive > 0) {
      this.currentStepIndex = active[currentIdxInActive - 1].index;
      this.history.push(this.currentStepIndex);
      return { success: true, stepIndex: this.currentStepIndex };
    }

    return { success: false, stepIndex: this.currentStepIndex };
  }

  /**
   * Navigates directly to a target step index.
   * @param {number} targetIndex
   * @returns {boolean}
   */
  goToStep(targetIndex) {
    if (targetIndex < 0 || targetIndex >= this.steps.length) return false;
    if (!this.isStepActive(targetIndex)) return false;

    this.currentStepIndex = targetIndex;
    this.history.push(targetIndex);
    return true;
  }

  /**
   * Serializes visible form payload according to active submission mode.
   * @returns {Object|URLSearchParams|string}
   */
  serializePayload() {
    // Collect visible fields from active steps only
    const activeSteps = this.getActiveSteps();
    const sanitizedData = {};

    for (const { step } of activeSteps) {
      for (const field of step.fields) {
        if (this.isFieldVisible(field) && this.formData[field.id] !== undefined) {
          sanitizedData[field.id] = this.formData[field.id];
        }
      }
    }

    if (this.mode === 'netlify') {
      return serializeNetlify(sanitizedData, {
        formName: this.id,
        botField: this.botField
      });
    }

    if (this.mode === 'whatsapp') {
      return serializeWhatsApp(sanitizedData, this.whatsapp, this.title);
    }

    // Default: Webhook JSON
    return serializeWebhook(sanitizedData, {
      formName: this.id,
      title: this.title
    });
  }

  /**
   * Full submission pipeline: validates all active steps and dispatches.
   * @returns {Promise<{ success: boolean, payload?: any, result?: any, errors?: Object }>}
   */
  async submit() {
    const validation = this.validateAll();
    if (!validation.valid) {
      return {
        success: false,
        errors: validation.errors
      };
    }

    const payload = this.serializePayload();

    if (this.mode === 'whatsapp') {
      return {
        success: true,
        mode: 'whatsapp',
        whatsappUrl: payload,
        payload
      };
    }

    if (this.mode === 'netlify') {
      const res = await submitNetlify(this.endpoint || '/', payload);
      return {
        success: res.success,
        mode: 'netlify',
        result: res,
        payload
      };
    }

    // Webhook mode
    if (this.endpoint) {
      const res = await submitWebhook(this.endpoint, payload);
      return {
        success: res.success,
        mode: 'webhook',
        result: res,
        payload
      };
    }

    // No endpoint specified, return serialized payload directly
    return {
      success: true,
      mode: 'webhook',
      payload
    };
  }

  reset() {
    this.formData = {};
    this.errors = {};
    this.currentStepIndex = 0;
    this.history = [0];

    for (const step of this.steps) {
      for (const f of step.fields) {
        if (f.defaultValue !== undefined) {
          this.formData[f.id] = f.defaultValue;
        }
      }
    }
    this._alignStepIndex();
  }
}

// --- src/forms/element.js ---

/**
 * OpenForms Custom Web Component (<open-forms>)
 * Drop-in, zero-dependency multi-step wizard web component with Shadow/Light DOM,
 * Form-Associated Custom Element (FACE) support, dynamic conditional branching,
 * file upload simulation, and accessible progress indicators.
 */



class OpenFormsElement extends (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) {
  static get formAssociated() {
    return true;
  }

  static get observedAttributes() {
    return [
      'schema',
      'endpoint',
      'mode',
      'whatsapp',
      'bot-field',
      'current-step',
      'theme',
      'render-mode',
      'light-dom'
    ];
  }

  constructor() {
    super();
    this.core = new OpenFormsCore();
    this._isSubmitting = false;
    this._submissionSuccess = false;
    this._submissionResponse = null;

    if (typeof this.attachInternals === 'function') {
      try {
        this.internals = this.attachInternals();
      } catch (_) {
        this.internals = null;
      }
    } else {
      this.internals = null;
    }

    const isLightDom = this.hasAttribute('light-dom') || this.getAttribute('render-mode') === 'light';
    this.root = isLightDom ? this : this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this._syncFromAttributes();
    this.render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    this._syncAttribute(name, newValue);
    if (this.isConnected) {
      this.render();
    }
  }

  _syncFromAttributes() {
    for (const attr of OpenFormsElement.observedAttributes) {
      if (this.hasAttribute(attr)) {
        this._syncAttribute(attr, this.getAttribute(attr));
      }
    }
  }

  _syncAttribute(name, value) {
    if (!value && value !== '0') return;

    switch (name) {
      case 'schema':
        try {
          const parsed = typeof value === 'string' ? JSON.parse(value) : value;
          this.setSchema(parsed);
        } catch (_) {}
        break;
      case 'endpoint':
        this.core.endpoint = value;
        break;
      case 'mode':
        this.core.mode = value;
        break;
      case 'whatsapp':
        this.core.whatsapp = value;
        break;
      case 'bot-field':
        this.core.botField = value;
        break;
      case 'current-step':
        this.goToStep(parseInt(value, 10));
        break;
    }
  }

  // --- Public Methods ---

  setSchema(schema) {
    if (!schema) return;
    this.core.id = schema.id || this.core.id;
    this.core.title = schema.title || this.core.title;
    if (schema.endpoint) this.core.endpoint = schema.endpoint;
    if (schema.mode) this.core.mode = schema.mode;
    if (schema.whatsapp) this.core.whatsapp = schema.whatsapp;
    if (schema.steps) this.core.setSteps(schema.steps);
    if (schema.initialData) this.core.setFormData(schema.initialData);
    this.render();
  }

  getSchema() {
    return {
      id: this.core.id,
      title: this.core.title,
      steps: this.core.steps,
      endpoint: this.core.endpoint,
      mode: this.core.mode,
      whatsapp: this.core.whatsapp
    };
  }

  nextStep() {
    const res = this.core.nextStep();
    if (res.success) {
      this._emitStepChangeEvent();
    }
    this.render();
    return res;
  }

  prevStep() {
    const res = this.core.prevStep();
    if (res.success) {
      this._emitStepChangeEvent();
    }
    this.render();
    return res;
  }

  goToStep(index) {
    if (this.core.goToStep(index)) {
      this._emitStepChangeEvent();
      this.render();
      return true;
    }
    return false;
  }

  setFormData(data) {
    this.core.setFormData(data);
    this._updateFACEValue();
    this.render();
  }

  getFormData() {
    return this.core.getFormData();
  }

  validateField(fieldId) {
    const res = this.core.validateField(fieldId);
    this.render();
    return res;
  }

  validateCurrentStep() {
    const res = this.core.validateCurrentStep();
    this.render();
    return res;
  }

  validateAll() {
    const res = this.core.validateAll();
    this.render();
    return res;
  }

  async submit() {
    this._isSubmitting = true;
    this.render();

    try {
      const result = await this.core.submit();
      this._isSubmitting = false;

      if (result.success) {
        this._submissionSuccess = true;
        this._submissionResponse = result;

        this.dispatchEvent(new CustomEvent('open-forms:submit', {
          bubbles: true,
          composed: true,
          detail: result
        }));
      }

      this.render();
      return result;
    } catch (err) {
      this._isSubmitting = false;
      this.render();
      return { success: false, error: err.message };
    }
  }

  reset() {
    this.core.reset();
    this._isSubmitting = false;
    this._submissionSuccess = false;
    this._submissionResponse = null;
    this._updateFACEValue();
    this._emitStepChangeEvent();
    this.render();
  }

  _emitStepChangeEvent() {
    const progress = this.core.getProgress();
    this.dispatchEvent(new CustomEvent('open-forms:step-change', {
      bubbles: true,
      composed: true,
      detail: {
        stepIndex: this.core.currentStepIndex,
        step: this.core.getCurrentStep(),
        currentStep: progress.currentStep,
        totalSteps: progress.totalSteps,
        percentage: progress.percentage
      }
    }));
  }

  _updateFACEValue() {
    if (this.internals && typeof this.internals.setFormValue === 'function') {
      const data = this.core.getFormData();
      const fd = new FormData();
      for (const [k, v] of Object.entries(data)) {
        if (v !== undefined && v !== null) {
          fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
        }
      }
      this.internals.setFormValue(fd);
    }
  }

  // --- Rendering & CSS ---

  _getStyles() {
    return `
      :host {
        display: block;
        box-sizing: border-box;
        font-family: var(--open-forms-font, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
        color: var(--open-forms-text, #f1f5f9);
        --primary: var(--open-forms-primary, #6366f1);
        --primary-glow: var(--open-forms-glow, rgba(99, 102, 241, 0.25));
        --surface: var(--open-forms-bg, #0b1120);
        --surface-card: var(--open-forms-card, rgba(30, 41, 59, 0.7));
        --border: var(--open-forms-border, rgba(255, 255, 255, 0.1));
        --text-muted: var(--open-forms-muted, #94a3b8);
        --radius: var(--open-forms-radius, 1rem);
        --error: #f43f5e;
      }
      *, *::before, *::after { box-sizing: inherit; }
      .forms-container {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 1.75rem;
        max-width: 640px;
        margin: 0 auto;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5);
      }
      .forms-header {
        margin-bottom: 1.5rem;
      }
      .forms-title {
        font-size: 1.35rem;
        font-weight: 700;
        margin: 0 0 0.5rem;
        color: #fff;
      }
      .forms-desc {
        font-size: 0.9rem;
        color: var(--text-muted);
        margin: 0;
      }

      /* Progress Bar */
      .progress-wrapper {
        margin-bottom: 1.5rem;
      }
      .progress-label-row {
        display: flex;
        justify-content: space-between;
        font-size: 0.8rem;
        color: var(--text-muted);
        margin-bottom: 0.5rem;
        font-weight: 500;
      }
      .progress-track {
        height: 6px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 9999px;
        overflow: hidden;
      }
      .progress-fill {
        height: 100%;
        background: var(--primary);
        border-radius: 9999px;
        transition: width 0.3s ease;
        box-shadow: 0 0 10px var(--primary-glow);
      }

      /* Field Controls */
      .field-group {
        margin-bottom: 1.25rem;
      }
      .field-label {
        display: block;
        font-size: 0.875rem;
        font-weight: 600;
        color: #e2e8f0;
        margin-bottom: 0.4rem;
      }
      .field-label .required-star {
        color: var(--error);
        margin-left: 0.2rem;
      }
      .field-input, .field-select, .field-textarea {
        width: 100%;
        background: var(--surface-card);
        border: 1px solid var(--border);
        border-radius: 0.5rem;
        padding: 0.7rem 0.9rem;
        color: #fff;
        font-size: 0.925rem;
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      .field-input:focus, .field-select:focus, .field-textarea:focus {
        outline: none;
        border-color: var(--primary);
        box-shadow: 0 0 8px var(--primary-glow);
      }
      .field-input.has-error, .field-select.has-error, .field-textarea.has-error {
        border-color: var(--error);
      }
      .field-error-msg {
        font-size: 0.775rem;
        color: var(--error);
        margin-top: 0.35rem;
        display: flex;
        align-items: center;
        gap: 0.25rem;
      }

      /* Radio & Checkbox */
      .choice-group {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .choice-item {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.9rem;
        color: #e2e8f0;
        cursor: pointer;
      }
      .choice-item input {
        accent-color: var(--primary);
        width: 16px;
        height: 16px;
        cursor: pointer;
      }

      /* File Upload Zone */
      .file-dropzone {
        border: 2px dashed var(--border);
        border-radius: 0.75rem;
        padding: 1.5rem;
        text-align: center;
        background: rgba(255, 255, 255, 0.02);
        cursor: pointer;
        transition: border-color 0.2s, background 0.2s;
      }
      .file-dropzone:hover, .file-dropzone.drag-over {
        border-color: var(--primary);
        background: rgba(99, 102, 241, 0.05);
      }
      .file-preview {
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: var(--surface-card);
        border: 1px solid var(--border);
        border-radius: 0.5rem;
        padding: 0.65rem 0.85rem;
        margin-top: 0.5rem;
        font-size: 0.85rem;
      }
      .file-remove-btn {
        background: transparent;
        border: none;
        color: var(--error);
        cursor: pointer;
        font-size: 1.1rem;
      }

      /* Action Navigation */
      .actions-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 1.75rem;
        border-top: 1px solid var(--border);
        padding-top: 1.25rem;
      }
      .btn {
        padding: 0.7rem 1.4rem;
        border-radius: 0.5rem;
        font-size: 0.925rem;
        font-weight: 600;
        cursor: pointer;
        border: none;
        transition: all 0.2s;
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        text-decoration: none;
      }
      .btn-primary {
        background: var(--primary);
        color: #fff;
      }
      .btn-primary:hover:not(:disabled) {
        opacity: 0.9;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px var(--primary-glow);
      }
      .btn-primary:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .btn-secondary {
        background: var(--surface-card);
        border: 1px solid var(--border);
        color: #fff;
      }
      .btn-secondary:hover:not(:disabled) {
        background: rgba(255, 255, 255, 0.1);
      }
      .btn-success {
        background: #10b981;
        color: #fff;
      }
      .btn-success:hover { opacity: 0.9; }

      /* Success Screen */
      .success-box {
        text-align: center;
        padding: 2rem 1rem;
      }
      .success-icon {
        width: 64px;
        height: 64px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.2);
        color: #10b981;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2rem;
        margin: 0 auto 1.25rem;
      }
    `;
  }

  render() {
    if (!this.root) return;

    if (this._submissionSuccess) {
      this.root.innerHTML = `
        <style>${this._getStyles()}</style>
        <div class="forms-container">
          <div class="success-box">
            <div class="success-icon">&check;</div>
            <h3 style="margin: 0 0 0.5rem; font-size: 1.4rem; color: #fff;">Submission Received!</h3>
            <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1.5rem;">
              Thank you for reaching out. We have successfully logged your submission.
            </p>
            ${this._submissionResponse?.whatsappUrl ? `
              <div style="margin-bottom: 1.5rem;">
                <a href="${this._submissionResponse.whatsappUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-success">
                  💬 Continue to WhatsApp
                </a>
              </div>
            ` : ''}
            <button class="btn btn-secondary" id="btn-submit-another">Submit Another Response</button>
          </div>
        </div>
      `;
      this.root.querySelector('#btn-submit-another')?.addEventListener('click', () => {
        this.reset();
      });
      return;
    }

    const currentStep = this.core.getCurrentStep();
    const progress = this.core.getProgress();
    const isFirst = this.core.isFirstStep();
    const isLast = this.core.isLastStep();

    if (!currentStep) {
      this.root.innerHTML = `
        <style>${this._getStyles()}</style>
        <div class="forms-container">
          <div style="text-align: center; color: var(--text-muted); padding: 2rem;">No active steps defined.</div>
        </div>
      `;
      return;
    }

    const visibleFields = currentStep.fields.filter(f => this.core.isFieldVisible(f));

    this.root.innerHTML = `
      <style>${this._getStyles()}</style>
      <div class="forms-container">
        <!-- Header -->
        <div class="forms-header">
          <h3 class="forms-title">${currentStep.title || this.core.title}</h3>
          ${currentStep.description ? `<p class="forms-desc">${currentStep.description}</p>` : ''}
        </div>

        <!-- Accessible Progress Bar -->
        <div class="progress-wrapper">
          <div class="progress-label-row">
            <span>Step ${progress.currentStep} of ${progress.totalSteps}</span>
            <span>${progress.percentage}% Completed</span>
          </div>
          <div
            class="progress-track"
            role="progressbar"
            aria-valuenow="${progress.percentage}"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuetext="Step ${progress.currentStep} of ${progress.totalSteps}, ${progress.percentage} percent complete">
            <div class="progress-fill" style="width: ${progress.percentage}%;"></div>
          </div>
        </div>

        <!-- Form Body -->
        <form id="step-form" novalidate>
          ${visibleFields.map(field => this._renderField(field)).join('')}

          <!-- Navigation Controls -->
          <div class="actions-row">
            <div>
              ${!isFirst ? `<button type="button" class="btn btn-secondary" id="btn-prev">&larr; Back</button>` : ''}
            </div>
            <div>
              ${isLast ? `
                <button type="submit" class="btn btn-primary" id="btn-submit" ${this._isSubmitting ? 'disabled' : ''}>
                  ${this._isSubmitting ? 'Submitting...' : 'Submit Form &check;'}
                </button>
              ` : `
                <button type="button" class="btn btn-primary" id="btn-next">
                  Next Step &rarr;
                </button>
              `}
            </div>
          </div>
        </form>
      </div>
    `;

    this._attachEventListeners();
  }

  _renderField(field) {
    const value = this.core.formData[field.id] !== undefined ? this.core.formData[field.id] : '';
    const error = this.core.errors[field.id];
    const hasError = !!error;

    let inputHtml = '';

    switch (field.type) {
      case 'textarea':
        inputHtml = `
          <textarea
            class="field-textarea ${hasError ? 'has-error' : ''}"
            id="input-${field.id}"
            data-field-id="${field.id}"
            rows="${field.rows || 3}"
            placeholder="${field.placeholder || ''}"
            ${field.required ? 'required' : ''}>${value}</textarea>
        `;
        break;

      case 'select':
        inputHtml = `
          <select
            class="field-select ${hasError ? 'has-error' : ''}"
            id="input-${field.id}"
            data-field-id="${field.id}"
            ${field.required ? 'required' : ''}>
            <option value="" disabled ${!value ? 'selected' : ''}>${field.placeholder || 'Select an option'}</option>
            ${(field.options || []).map(opt => {
              const optVal = typeof opt === 'object' ? opt.value : opt;
              const optLabel = typeof opt === 'object' ? opt.label : opt;
              return `<option value="${optVal}" ${String(value) === String(optVal) ? 'selected' : ''}>${optLabel}</option>`;
            }).join('')}
          </select>
        `;
        break;

      case 'radio':
        inputHtml = `
          <div class="choice-group">
            ${(field.options || []).map(opt => {
              const optVal = typeof opt === 'object' ? opt.value : opt;
              const optLabel = typeof opt === 'object' ? opt.label : opt;
              const checked = String(value) === String(optVal);
              return `
                <label class="choice-item">
                  <input
                    type="radio"
                    name="${field.id}"
                    value="${optVal}"
                    data-field-id="${field.id}"
                    ${checked ? 'checked' : ''}>
                  <span>${optLabel}</span>
                </label>
              `;
            }).join('')}
          </div>
        `;
        break;

      case 'checkbox':
        inputHtml = `
          <label class="choice-item">
            <input
              type="checkbox"
              id="input-${field.id}"
              data-field-id="${field.id}"
              ${value === true || value === 'true' ? 'checked' : ''}>
            <span>${field.label || 'Agree'}</span>
          </label>
        `;
        break;

      case 'file':
        inputHtml = `
          <div class="file-dropzone" id="dropzone-${field.id}" data-field-id="${field.id}">
            <div style="font-size: 1.5rem; margin-bottom: 0.25rem;">📎</div>
            <div style="font-size: 0.85rem; color: #fff; font-weight: 600;">Drag & drop file here or click to browse</div>
            <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.2rem;">
              ${field.accept ? `Accepted formats: ${field.accept}` : 'All formats'} ${field.maxSize ? `(Max: ${field.maxSize})` : ''}
            </div>
            <input
              type="file"
              id="file-input-${field.id}"
              data-field-id="${field.id}"
              style="display: none;"
              ${field.accept ? `accept="${field.accept}"` : ''}>
          </div>
          ${value && typeof value === 'object' ? `
            <div class="file-preview">
              <span>📄 <strong>${value.name}</strong> (${Math.round((value.size || 0) / 1024)} KB)</span>
              <button type="button" class="file-remove-btn" data-remove-file="${field.id}" title="Remove file">&times;</button>
            </div>
          ` : ''}
        `;
        break;

      default: // text, email, tel, number, url, etc.
        inputHtml = `
          <input
            type="${field.type || 'text'}"
            class="field-input ${hasError ? 'has-error' : ''}"
            id="input-${field.id}"
            data-field-id="${field.id}"
            value="${value}"
            placeholder="${field.placeholder || ''}"
            ${field.required ? 'required' : ''}>
        `;
    }

    return `
      <div class="field-group" id="group-${field.id}">
        ${field.type !== 'checkbox' ? `
          <label class="field-label" for="input-${field.id}">
            ${field.label}
            ${field.required ? `<span class="required-star">*</span>` : ''}
          </label>
        ` : ''}
        ${inputHtml}
        ${hasError ? `<div class="field-error-msg">⚠️ ${error}</div>` : ''}
      </div>
    `;
  }

  _attachEventListeners() {
    const root = this.root;

    // Field value sync
    root.querySelectorAll('input, select, textarea').forEach(input => {
      const fieldId = input.getAttribute('data-field-id');
      if (!fieldId) return;

      const syncHandler = (e) => {
        let val = e.target.value;
        if (e.target.type === 'checkbox') {
          val = e.target.checked;
        } else if (e.target.type === 'radio') {
          if (!e.target.checked) return;
        }
        this.core.setFieldValue(fieldId, val);
        this._updateFACEValue();

        this.dispatchEvent(new CustomEvent('open-forms:field-change', {
          bubbles: true,
          composed: true,
          detail: { fieldId, value: val, formData: this.core.getFormData() }
        }));
      };

      input.addEventListener('input', syncHandler);
      input.addEventListener('change', syncHandler);

      // Blur validation
      input.addEventListener('blur', () => {
        const res = this.core.validateField(fieldId);
        const group = root.querySelector(`#group-${fieldId}`);
        if (!group) return;

        const existingErr = group.querySelector('.field-error-msg');
        if (!res.valid && res.error) {
          input.classList.add('has-error');
          if (!existingErr) {
            const errDiv = document.createElement('div');
            errDiv.className = 'field-error-msg';
            errDiv.innerHTML = `⚠️ ${res.error}`;
            group.appendChild(errDiv);
          } else {
            existingErr.innerHTML = `⚠️ ${res.error}`;
          }
        } else {
          input.classList.remove('has-error');
          if (existingErr) existingErr.remove();
        }
      });
    });

    // File Dropzones
    root.querySelectorAll('.file-dropzone').forEach(dropzone => {
      const fieldId = dropzone.getAttribute('data-field-id');
      const fileInput = root.querySelector(`#file-input-${fieldId}`);
      if (!fileInput) return;

      dropzone.addEventListener('click', () => fileInput.click());

      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('drag-over');
      });

      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('drag-over');
      });

      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('drag-over');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          this._handleFileSelection(fieldId, e.dataTransfer.files[0]);
        }
      });

      fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          this._handleFileSelection(fieldId, e.target.files[0]);
        }
      });
    });

    // Remove file button
    root.querySelectorAll('[data-remove-file]').forEach(btn => {
      btn.addEventListener('click', () => {
        const fieldId = btn.getAttribute('data-remove-file');
        this.core.setFieldValue(fieldId, null);
        this.render();
      });
    });

    // Navigation buttons
    const btnNext = root.querySelector('#btn-next');
    if (btnNext) {
      btnNext.addEventListener('click', () => {
        this.nextStep();
      });
    }

    const btnPrev = root.querySelector('#btn-prev');
    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        this.prevStep();
      });
    }

    const stepForm = root.querySelector('#step-form');
    if (stepForm) {
      stepForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this.core.isLastStep()) {
          this.submit();
        } else {
          this.nextStep();
        }
      });
    }
  }

  async _handleFileSelection(fieldId, file) {
    const currentStep = this.core.getCurrentStep();
    const field = currentStep?.fields.find(f => f.id === fieldId);
    if (!field) return;

    // Validate file
    const validation = validateFile(file, {
      accept: field.accept,
      maxSize: field.maxSize
    });

    if (!validation.valid) {
      this.core.errors[fieldId] = validation.error;
      this.render();
      return;
    }

    // Simulate file upload with Base64 capture
    const uploadedFileMeta = await simulateFileUpload(file);
    this.core.setFieldValue(fieldId, uploadedFileMeta);
    this.render();
  }
}

// Auto-registration
if (typeof customElements !== 'undefined' && !customElements.get('open-forms')) {
  customElements.define('open-forms', OpenFormsElement);
}

  return {
    OpenForms: OpenFormsElement,
    OpenFormsElement: OpenFormsElement,
    OpenFormsCore: OpenFormsCore,
    evaluateCondition: evaluateCondition,
    validateFile: validateFile,
    simulateFileUpload: simulateFileUpload,
    validateValue: validateValue,
    validateForm: validateForm,
    EMAIL_REGEX: EMAIL_REGEX,
    PHONE_REGEX: PHONE_REGEX,
    URL_REGEX: URL_REGEX,
    serializeNetlify: serializeNetlify,
    serializeWebhook: serializeWebhook,
    serializeWhatsApp: serializeWhatsApp
  };
}));
