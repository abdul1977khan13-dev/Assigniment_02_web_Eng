/**
 * validate.js
 * PART A – Client-Side Validation (JavaScript)
 * PAF-IAST Internship Registration Portal
 */

'use strict';

/* ─────────────────────────── CONSTANTS ─────────────────────────── */
const STUDENT_ID_REGEX = /^[A-Z]{2}\d{2}-[A-Z]{2,4}-\d{3}$/;      // FA21-BCS-001
const CNIC_REGEX        = /^\d{5}-\d{7}-\d{1}$/;                    // 12345-1234567-1
const PHONE_REGEX       = /^03\d{9}$/;                               // 03xxxxxxxxx
const EMAIL_REGEX       = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let ajaxTimer = null;
let emailAvailable = null;
let currentStep = 1;
const TOTAL_STEPS = 4;

/* ─────────────────────────── DOM READY ─────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  setupReveal();
  setupScrollBar();
  setupPasswordStrength();
  setupEmailAjax();
  setupFileDropZone();
  setupCNICAutoFormat();
  updateStepUI();
});

/* ─────────────────────── SCROLL ANIMATIONS ─────────────────────── */
function setupReveal() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

function setupScrollBar() {
  window.addEventListener('scroll', () => {
    const el = document.documentElement;
    const pct = (el.scrollTop / (el.scrollHeight - el.clientHeight)) * 100;
    document.getElementById('progressBar').style.width = pct + '%';
  });
}

/* ─────────────────────── PASSWORD STRENGTH ─────────────────────── */
function setupPasswordStrength() {
  const pw = document.getElementById('password');
  pw.addEventListener('input', () => {
    const v   = pw.value;
    const len = v.length >= 8;
    const up  = /[A-Z]/.test(v);
    const lo  = /[a-z]/.test(v);
    const num = /[0-9]/.test(v);
    const sp  = /[!@#$%^&*(),.?":{}|<>_\-]/.test(v);

    const score = [len, up, lo, num, sp].filter(Boolean).length;

    // Bar
    const bar = document.getElementById('pwBar');
    bar.style.width = (score / 5 * 100) + '%';
    bar.style.background = score <= 1 ? '#ef4444'
                         : score <= 3 ? '#f59e0b'
                                      : '#22c55e';

    // Criteria icons
    setCrit('crit-len',     len, '8+ characters');
    setCrit('crit-upper',   up,  'Uppercase');
    setCrit('crit-lower',   lo,  'Lowercase');
    setCrit('crit-num',     num, 'Number');
    setCrit('crit-special', sp,  'Special char');
  });
}

function setCrit(id, met, label) {
  const el = document.getElementById(id);
  el.textContent = (met ? '✓ ' : '✗ ') + label;
  el.classList.toggle('met', met);
}

/* ─────────────── CNIC AUTO-HYPHEN FORMAT ─────────────── */
function setupCNICAutoFormat() {
  const cnic = document.getElementById('cnic');
  cnic.addEventListener('input', () => {
    let v = cnic.value.replace(/\D/g, '');
    if (v.length > 5)  v = v.slice(0,5)  + '-' + v.slice(5);
    if (v.length > 13) v = v.slice(0,13) + '-' + v.slice(13);
    cnic.value = v;
  });
}

/* ─────────────── AJAX EMAIL AVAILABILITY CHECK ─────────────── */
function setupEmailAjax() {
  const emailInput = document.getElementById('email');
  const statusEl   = document.getElementById('emailStatus');

  emailInput.addEventListener('input', () => {
    const val = emailInput.value.trim();
    clearTimeout(ajaxTimer);
    emailAvailable = null;
    statusEl.textContent = '';

    if (!EMAIL_REGEX.test(val)) return;

    statusEl.textContent = '⏳';
    ajaxTimer = setTimeout(() => {
      checkEmailAjax(val, statusEl, emailInput);
    }, 700);
  });
}

function checkEmailAjax(email, statusEl, inputEl) {
  const params = new URLSearchParams({ email });

  fetch('check_email.php?' + params.toString())
    .then(r => r.json())
    .then(data => {
      if (data.available) {
        statusEl.textContent = '✅';
        emailAvailable = true;
        inputEl.classList.replace('invalid', 'valid') || inputEl.classList.add('valid');
        setError('err-email', '');
      } else {
        statusEl.textContent = '❌';
        emailAvailable = false;
        inputEl.classList.replace('valid', 'invalid') || inputEl.classList.add('invalid');
        setError('err-email', 'This email is already registered.');
      }
    })
    .catch(() => {
      // If PHP not running (static demo), silently pass
      statusEl.textContent = '✅';
      emailAvailable = true;
    });
}

/* ─────────────────────── FILE DROP ZONE ─────────────────────── */
function setupFileDropZone() {
  const zone    = document.getElementById('dropZone');
  const input   = document.getElementById('resume');
  const content = document.getElementById('dropContent');

  zone.addEventListener('dragover',  e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) {
      // Replace the file input's files via DataTransfer
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      updateDropUI(file, content);
    }
  });

  input.addEventListener('change', () => {
    if (input.files[0]) updateDropUI(input.files[0], content);
  });
}

function updateDropUI(file, content) {
  const valid = validateFile(file);
  content.innerHTML = valid
    ? `<div class="file-drop-icon">✅</div><div class="file-drop-text">${file.name}</div><div class="file-drop-sub">${(file.size/1024/1024).toFixed(2)} MB</div>`
    : `<div class="file-drop-icon">❌</div><div class="file-drop-text">Invalid file</div><div class="file-drop-sub">${valid === false ? 'PDF only, max 2MB' : ''}</div>`;
}

function validateFile(file) {
  if (!file) return false;
  if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) return false;
  if (file.size > 2 * 1024 * 1024) return false;
  return true;
}

/* ─────────────────────── STEP NAVIGATION ─────────────────────── */
function nextStep(step) {
  if (!validateStep(step)) return;
  markStepDone(step);
  currentStep = step + 1;
  showStep(currentStep);
  if (currentStep === TOTAL_STEPS) populateReview();
}

function prevStep(step) {
  currentStep = step - 1;
  document.getElementById(`step-indicator-${step}`).classList.remove('active', 'done');
  showStep(currentStep);
}

function showStep(n) {
  document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
  document.getElementById(`step-${n}`).classList.add('active');
  updateStepUI();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateStepUI() {
  updateProgress();
}

function markStepDone(n) {
  const ind = document.getElementById(`step-indicator-${n}`);
  ind.classList.remove('active');
  ind.classList.add('done');
  ind.querySelector('.step-circle').textContent = '✓';
  const next = document.getElementById(`step-indicator-${n + 1}`);
  if (next) next.classList.add('active');
}

function updateProgress() {
  const pct = ((currentStep - 1) / TOTAL_STEPS) * 100;
  document.getElementById('progressBar').style.width = pct + '%';
}

/* ─────────────────────── STEP VALIDATORS ─────────────────────── */
function validateStep(step) {
  let ok = true;
  clearAllErrors();

  if (step === 1) {
    if (!STUDENT_ID_REGEX.test(val('student_id'))) {
      setError('err-student_id', 'Format must be like FA21-BCS-001'); ok = false;
      markInvalid('student_id');
    } else markValid('student_id');

    if (val('full_name').trim().length < 3) {
      setError('err-full_name', 'Full name must be at least 3 characters'); ok = false;
      markInvalid('full_name');
    } else markValid('full_name');

    if (!CNIC_REGEX.test(val('cnic'))) {
      setError('err-cnic', 'Format must be 12345-1234567-1'); ok = false;
      markInvalid('cnic');
    } else markValid('cnic');

    if (!PHONE_REGEX.test(val('phone'))) {
      setError('err-phone', 'Format: 03xxxxxxxxx (11 digits, starts with 03)'); ok = false;
      markInvalid('phone');
    } else markValid('phone');
  }

  if (step === 2) {
    const email = val('email');
    if (!EMAIL_REGEX.test(email)) {
      setError('err-email', 'Enter a valid email address'); ok = false;
      markInvalid('email');
    } else if (emailAvailable === false) {
      setError('err-email', 'This email is already registered'); ok = false;
      markInvalid('email');
    } else markValid('email');

    const pw = val('password');
    if (!isStrongPassword(pw)) {
      setError('err-password', 'Password must be 8+ chars with uppercase, lowercase, number & special char'); ok = false;
      markInvalid('password');
    } else markValid('password');

    if (val('confirm_password') !== pw) {
      setError('err-confirm_password', 'Passwords do not match'); ok = false;
      markInvalid('confirm_password');
    } else markValid('confirm_password');
  }

  if (step === 3) {
    if (!val('department')) {
      setError('err-department', 'Please select a department'); ok = false;
    }

    const cgpa = parseFloat(val('cgpa'));
    if (isNaN(cgpa) || cgpa < 0 || cgpa > 4) {
      setError('err-cgpa', 'CGPA must be between 0.00 and 4.00'); ok = false;
      markInvalid('cgpa');
    } else markValid('cgpa');
  }

  if (step === 4) {
    const file = document.getElementById('resume').files[0];
    if (!file) {
      setError('err-resume', 'Please upload your resume'); ok = false;
    } else if (!validateFile(file)) {
      setError('err-resume', 'Only PDF files under 2MB are accepted'); ok = false;
    }
  }

  return ok;
}

/* ─────────────────────── REVIEW SUMMARY ─────────────────────── */
function populateReview() {
  const fields = [
    { key: 'Student ID',   id: 'student_id' },
    { key: 'Full Name',    id: 'full_name' },
    { key: 'Email',        id: 'email' },
    { key: 'CNIC',         id: 'cnic' },
    { key: 'Phone',        id: 'phone' },
    { key: 'Department',   id: 'department' },
    { key: 'CGPA',         id: 'cgpa' },
  ];
  const rc = document.getElementById('reviewContent');
  rc.innerHTML = fields.map(f => `
    <div class="review-item">
      <div class="rv-key">${f.key}</div>
      <div class="rv-val">${val(f.id) || '—'}</div>
    </div>
  `).join('');

  const file = document.getElementById('resume').files[0];
  rc.innerHTML += `<div class="review-item">
    <div class="rv-key">Resume</div>
    <div class="rv-val">${file ? file.name : '—'}</div>
  </div>`;
}

/* ─────────────────────── FORM SUBMIT ─────────────────────── */
document.getElementById('registrationForm').addEventListener('submit', function(e) {
  if (!validateStep(4)) { e.preventDefault(); return; }

  const btn     = document.getElementById('submitBtn');
  const spinner = document.getElementById('submitSpinner');
  btn.disabled  = true;
  spinner.hidden = false;
  btn.querySelector('.submit-text').textContent = 'Submitting…';

  // If no PHP backend, show success
  if (!window.location.protocol.startsWith('http')) {
    e.preventDefault();
    setTimeout(() => {
      document.getElementById('registrationForm').querySelectorAll('.form-step').forEach(s => s.style.display = 'none');
      document.querySelector('.step-indicator').style.display = 'none';
      document.getElementById('formSuccess').hidden = false;
    }, 1200);
  }
});

function resetForm() {
  document.getElementById('registrationForm').reset();
  document.getElementById('formSuccess').hidden = true;
  document.querySelectorAll('.form-step').forEach(s => s.style.display = '');
  document.querySelector('.step-indicator').style.display = '';
  currentStep = 1;
  showStep(1);
  // Reset step indicators
  for (let i = 1; i <= TOTAL_STEPS; i++) {
    const ind = document.getElementById(`step-indicator-${i}`);
    ind.classList.remove('done', 'active');
    ind.querySelector('.step-circle').textContent = i;
  }
  document.getElementById('step-indicator-1').classList.add('active');
}

/* ─────────────────────── HELPERS ─────────────────────── */
function val(id) {
  return (document.getElementById(id)?.value || '').trim();
}
function setError(eid, msg) {
  const el = document.getElementById(eid);
  if (el) el.textContent = msg;
}
function clearAllErrors() {
  document.querySelectorAll('.field-error').forEach(e => e.textContent = '');
}
function markValid(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('invalid');
  el.classList.add('valid');
}
function markInvalid(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('valid');
  el.classList.add('invalid');
}
function isStrongPassword(pw) {
  return pw.length >= 8
    && /[A-Z]/.test(pw)
    && /[a-z]/.test(pw)
    && /[0-9]/.test(pw)
    && /[!@#$%^&*(),.?":{}|<>_\-]/.test(pw);
}

function togglePw(id) {
  const inp = document.getElementById(id);
  inp.type = inp.type === 'password' ? 'text' : 'password';
}
