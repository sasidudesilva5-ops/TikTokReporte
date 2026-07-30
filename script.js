(function() {
  'use strict';

  // ====== MOBILE MENU ======
  const mobileBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }

  // ====== TOAST SYSTEM ======
  const toast = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message, type = 'success') {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.className = `fixed bottom-6 right-6 z-50 glass-card px-6 py-4 flex items-center gap-3 text-white text-sm translate-y-0 opacity-100 pointer-events-auto transition-all duration-300 toast-${type}`;

    const iconMap = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle' };
    const colorMap = { success: 'text-green-400', error: 'text-[#ff0050]', info: 'text-blue-400' };

    toast.innerHTML = `<i class="fas ${iconMap[type] || iconMap.info} ${colorMap[type] || colorMap.info}"></i> ${message}`;

    toastTimer = setTimeout(() => {
      toast.classList.replace('translate-y-0', 'translate-y-4');
      toast.classList.replace('opacity-100', 'opacity-0');
      toast.classList.replace('pointer-events-auto', 'pointer-events-none');
    }, 3500);
  }

  // ====== REPORT FORM ======
  const reportForm = document.getElementById('reportForm');
  const username = document.getElementById('username');
  const profileLink = document.getElementById('profileLink');
  const otherReasonWrap = document.getElementById('otherReasonWrap');
  const otherReason = document.getElementById('otherReason');
  const details = document.getElementById('details');
  const agreeCheck = document.getElementById('agreeCheck');
  const submitBtn = document.getElementById('submitBtn');

  if (reportForm) {
    // Show "Other" textarea
    document.querySelectorAll('input[name="reason"]').forEach(r => {
      r.addEventListener('change', () => {
        if (r.value === 'Other' && r.checked) {
          otherReasonWrap.style.display = 'block';
        } else {
          otherReasonWrap.style.display = 'none';
        }
      });
    });

    // File upload
    const fileDrop = document.getElementById('fileDrop');
    const fileInput = document.getElementById('fileInput');
    const filePreview = document.getElementById('filePreview');
    let uploadedFiles = [];

    if (fileDrop && fileInput) {
      fileDrop.addEventListener('click', () => fileInput.click());

      fileDrop.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileDrop.classList.add('dragover');
      });

      fileDrop.addEventListener('dragleave', () => {
        fileDrop.classList.remove('dragover');
      });

      fileDrop.addEventListener('drop', (e) => {
        e.preventDefault();
        fileDrop.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
      });

      fileInput.addEventListener('change', () => {
        handleFiles(fileInput.files);
      });

      function handleFiles(files) {
        Array.from(files).forEach(file => {
          if (!file.type.startsWith('image/')) return;
          if (file.size > 5 * 1024 * 1024) {
            showToast(`"${file.name}" exceeds 5MB limit`, 'error');
            return;
          }
          uploadedFiles.push(file);
          const reader = new FileReader();
          reader.onload = (e) => {
            const div = document.createElement('div');
            div.className = 'file-preview-item animate-fade-in';
            div.innerHTML = `
              <img src="${e.target.result}" alt="${file.name}" />
              <button class="remove-file" data-name="${file.name}"><i class="fas fa-times"></i></button>
            `;
            div.querySelector('.remove-file').addEventListener('click', () => {
              uploadedFiles = uploadedFiles.filter(f => f.name !== file.name);
              div.remove();
            });
            filePreview.appendChild(div);
          };
          reader.readAsDataURL(file);
        });
        fileInput.value = '';
      }
    }

    // Form submission
    reportForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const selectedReason = document.querySelector('input[name="reason"]:checked');
      const isAgreed = agreeCheck.checked;

      if (!username.value.trim()) {
        showToast('Please enter a TikTok username.', 'error');
        username.focus();
        return;
      }

      if (!selectedReason) {
        showToast('Please select a reason for the report.', 'error');
        return;
      }

      if (selectedReason.value === 'Other' && !otherReason.value.trim()) {
        showToast('Please describe the issue.', 'error');
        otherReason.focus();
        return;
      }

      if (!isAgreed) {
        showToast('Please confirm the accuracy of your report.', 'error');
        return;
      }

      // Simulate submission
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<div class="spinner"></div> Submitting...';

      setTimeout(() => {
        const report = {
          id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5).toUpperCase(),
          username: username.value.trim(),
          profileLink: profileLink.value.trim() || '—',
          reason: selectedReason.value === 'Other' ? otherReason.value.trim() : selectedReason.value,
          details: details.value.trim() || '—',
          evidence: uploadedFiles.length,
          status: 'Pending',
          createdAt: new Date().toISOString(),
          updates: [
            { date: new Date().toISOString(), message: 'Report submitted successfully.' }
          ]
        };

        saveReport(report);
        showToast(`Report #${report.id} submitted successfully!`, 'success');
        reportForm.reset();
        otherReasonWrap.style.display = 'none';
        filePreview.innerHTML = '';
        uploadedFiles = [];
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Report';
      }, 1500);
    });
  }

  // ====== LOCAL STORAGE ======
  function getReports() {
    try {
      return JSON.parse(localStorage.getItem('tiktok_reports') || '[]');
    } catch { return []; }
  }

  function saveReport(report) {
    const reports = getReports();
    reports.unshift(report);
    localStorage.setItem('tiktok_reports', JSON.stringify(reports));
  }

  // ====== HISTORY PAGE ======
  const historyList = document.getElementById('historyList');
  const clearBtn = document.getElementById('clearHistoryBtn');
  const pagination = document.getElementById('pagination');
  let currentFilter = 'all';
  let currentPage = 1;
  const perPage = 5;

  if (historyList) {
    function renderHistory() {
      let reports = getReports();

      if (currentFilter !== 'all') {
        reports = reports.filter(r => r.status === currentFilter);
      }

      if (reports.length === 0) {
        historyList.innerHTML = `
          <div class="text-center py-20">
            <div class="w-20 h-20 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
              <i class="fas fa-inbox text-3xl text-white/20"></i>
            </div>
            <p class="text-white/40 text-lg">${currentFilter === 'all' ? 'No reports yet' : 'No matching reports'}</p>
            <p class="text-white/20 text-sm mt-1">${currentFilter === 'all' ? 'Submit your first report to see it here.' : 'Try a different filter.'}</p>
            ${currentFilter === 'all' ? `<a href="index.html#report" class="inline-flex items-center gap-2 mt-4 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#ff0050] to-[#e60046] text-white font-medium text-sm hover:shadow-lg hover:shadow-[#ff0050]/25 transition-all">
              <i class="fas fa-flag"></i> Report Now
            </a>` : ''}
          </div>
        `;
        pagination.classList.add('hidden');
        return;
      }

      pagination.classList.remove('hidden');
      const totalPages = Math.ceil(reports.length / perPage);
      if (currentPage > totalPages) currentPage = totalPages;

      const start = (currentPage - 1) * perPage;
      const pageItems = reports.slice(start, start + perPage);

      historyList.innerHTML = pageItems.map(r => {
        const statusClass = r.status === 'Pending' ? 'pending' : r.status === 'Under Review' ? 'review' : 'resolved';
        const iconMap = { 'Pending': 'fa-clock', 'Under Review': 'fa-search', 'Resolved': 'fa-check-circle' };
        const date = new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

        return `
          <div class="history-item animate-fade-in-up" style="animation-delay: 0.05s">
            <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ff0050]/20 to-transparent border border-[#ff0050]/20 flex items-center justify-center shrink-0">
              <i class="fas ${iconMap[r.status] || 'fa-flag'} text-[#ff0050] text-sm"></i>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-white font-semibold text-sm">@${r.username}</span>
                <span class="status-badge ${statusClass}">${r.status}</span>
              </div>
              <div class="text-white/30 text-xs mt-1">${r.reason} &middot; ${date} &middot; ID: ${r.id}</div>
            </div>
            <button class="view-report-btn text-white/30 hover:text-white/60 transition text-sm px-3 py-1.5 rounded-lg hover:bg-white/5" data-id="${r.id}">
              <i class="fas fa-chevron-right"></i>
            </button>
          </div>
        `;
      }).join('');

      // Pagination
      const pageNumbers = pagination.querySelector('.flex:last-child') || pagination;
      pageNumbers.innerHTML = `
        <button class="page-btn" data-page="${currentPage - 1}" ${currentPage <= 1 ? 'disabled style="opacity:0.3;cursor:default"' : ''}><i class="fas fa-chevron-left"></i></button>
        ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p =>
          `<button class="page-btn ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`
        ).join('')}
        <button class="page-btn" data-page="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled style="opacity:0.3;cursor:default"' : ''}><i class="fas fa-chevron-right"></i></button>
      `;

      pageNumbers.querySelectorAll('.page-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = parseInt(btn.dataset.page);
          if (p && p > 0 && p <= totalPages) {
            currentPage = p;
            renderHistory();
          }
        });
      });

      // View report detail
      document.querySelectorAll('.view-report-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.id;
          const reports = getReports();
          const report = reports.find(r => r.id === id);
          if (report) showReportDetail(report);
        });
      });
    }

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        currentPage = 1;
        renderHistory();
      });
    });

    // Clear history
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (getReports().length === 0) {
          showToast('No reports to clear.', 'info');
          return;
        }
        if (confirm('Are you sure you want to clear all reports? This cannot be undone.')) {
          localStorage.removeItem('tiktok_reports');
          renderHistory();
          showToast('All reports cleared.', 'info');
        }
      });
    }

    // Report detail modal
    function showReportDetail(report) {
      const overlay = document.createElement('div');
      overlay.className = 'fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in';
      overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

      const updatesHtml = report.updates.map(u =>
        `<div class="flex items-start gap-3 text-sm">
          <div class="w-2 h-2 rounded-full bg-[#ff0050] mt-1.5 shrink-0"></div>
          <div>
            <p class="text-white/70">${u.message}</p>
            <p class="text-white/30 text-xs">${new Date(u.date).toLocaleString()}</p>
          </div>
        </div>`
      ).join('');

      overlay.innerHTML = `
        <div class="glass-card p-6 sm:p-8 max-w-lg w-full max-h-[80vh] overflow-y-auto" onclick="event.stopPropagation()">
          <div class="flex items-center justify-between mb-6">
            <h3 class="text-white font-bold text-lg">Report Details</h3>
            <button class="close-modal text-white/30 hover:text-white/60 text-xl"><i class="fas fa-times"></i></button>
          </div>
          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <span class="text-white/40 text-sm">Report ID</span>
              <span class="text-white/80 text-sm font-mono">#${report.id}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-white/40 text-sm">Username</span>
              <span class="text-white/80 text-sm">@${report.username}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-white/40 text-sm">Reason</span>
              <span class="text-white/80 text-sm">${report.reason}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-white/40 text-sm">Status</span>
              <span class="status-badge ${report.status === 'Pending' ? 'pending' : report.status === 'Under Review' ? 'review' : 'resolved'}">${report.status}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-white/40 text-sm">Submitted</span>
              <span class="text-white/80 text-sm">${new Date(report.createdAt).toLocaleString()}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-white/40 text-sm">Evidence Files</span>
              <span class="text-white/80 text-sm">${report.evidence} file(s)</span>
            </div>
            ${report.details !== '—' ? `
            <div>
              <span class="text-white/40 text-sm block mb-1">Details</span>
              <p class="text-white/60 text-sm bg-white/5 rounded-xl p-3">${report.details}</p>
            </div>` : ''}
            <div>
              <span class="text-white/40 text-sm block mb-2">Updates</span>
              <div class="space-y-3">${updatesHtml}</div>
            </div>
          </div>
        </div>
      `;

      overlay.querySelector('.close-modal').addEventListener('click', () => overlay.remove());
      document.body.appendChild(overlay);
    }

    renderHistory();
  }

  // ====== FAQ (About Page) ======
  document.querySelectorAll('.faq-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(el => el.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });

  // ====== CONTACT FORM ======
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('contactName').value.trim();
      const email = document.getElementById('contactEmail').value.trim();
      const subject = document.getElementById('contactSubject').value;
      const message = document.getElementById('contactMessage').value.trim();

      if (!name) { showToast('Please enter your name.', 'error'); return; }
      if (!email || !email.includes('@')) { showToast('Please enter a valid email.', 'error'); return; }
      if (!subject) { showToast('Please select a subject.', 'error'); return; }
      if (!message) { showToast('Please write a message.', 'error'); return; }

      const btn = contactForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.innerHTML = '<div class="spinner"></div> Sending...';

      setTimeout(() => {
        showToast('Message sent successfully! We\'ll get back to you soon.', 'success');
        contactForm.reset();
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Message';
      }, 1200);
    });
  }

})();
