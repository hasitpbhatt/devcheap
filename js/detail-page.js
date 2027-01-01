const themeBtn = document.getElementById('theme-toggle');
if (themeBtn) {
const currentTheme = localStorage.getItem('theme') || 'dark';
document.documentElement.setAttribute('data-theme', currentTheme);
updateThemeIcons(currentTheme);

themeBtn.addEventListener('click', () => {
const newTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
document.documentElement.setAttribute('data-theme', newTheme);
localStorage.setItem('theme', newTheme);
updateThemeIcons(newTheme);
});
}

function updateThemeIcons(theme) {
const moonIcon = document.querySelector('.icon-moon');
const sunIcon = document.querySelector('.icon-sun');
if (moonIcon && sunIcon) {
if (theme === 'light') {
moonIcon.style.display = 'block';
sunIcon.style.display = 'none';
} else {
moonIcon.style.display = 'none';
sunIcon.style.display = 'block';
}
}
}

function showClaimFeedback(message) {
const el = document.getElementById('claim-feedback');
if (!el) return;
el.textContent = message;
el.hidden = false;
}

const copyBtn = document.getElementById('copy-coupon-btn');
if (copyBtn) {
copyBtn.addEventListener('click', () => {
const code = copyBtn.dataset.code;
navigator.clipboard.writeText(code).then(() => {
const originalHTML = copyBtn.innerHTML;
const originalLabel = copyBtn.getAttribute('aria-label');
copyBtn.classList.add('copied');
copyBtn.innerHTML = `<svg class="icon icon-check" width="14" height="14"><use href="/images/icons.svg#icon-check"/></svg> Copied: ${code}`;
copyBtn.setAttribute('aria-label', `Copied code ${code}`);
copyBtn.style.color = 'var(--green)';
copyBtn.style.borderColor = 'var(--green)';
showClaimFeedback(`Copied ${code} — paste it at signup or checkout on the provider's site.`);
setTimeout(() => {
copyBtn.innerHTML = originalHTML;
if (originalLabel) copyBtn.setAttribute('aria-label', originalLabel);
copyBtn.style.color = '';
copyBtn.style.borderColor = '';
copyBtn.classList.remove('copied');
}, 2000);
}).catch(err => {
console.error('Could not copy code:', err);
showClaimFeedback(`Copy didn't work — the code is ${code}. Select it manually or just use the offer link.`);
});
});
}

const claimBtn = document.getElementById('claim-offer-btn');
if (claimBtn) {
claimBtn.addEventListener('click', () => {
showClaimFeedback("Opening the provider's site in a new tab — you'll finish signup there. DevCheap never asks for card or payment details.");
});
}

// Fetch correction count for this deal
const correctionCountEl = document.getElementById('correction-count');
const dealIdEl = document.querySelector('[data-deal-id]');
if (correctionCountEl && dealIdEl) {
  const dealId = dealIdEl.dataset.dealId;
  if (dealId) {
    fetch(`/api/corrections?deal_id=${encodeURIComponent(dealId)}`)
      .then(res => res.json())
      .then(data => {
        if (data.count > 0) {
          correctionCountEl.textContent = data.count;
          correctionCountEl.style.display = 'inline';
        }
      })
      .catch(() => {}); // Silently fail
  }
}
