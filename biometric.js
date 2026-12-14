// Biometric Attendance JavaScript Functions
// Add this to your index.html <script> section or link it as a separate file

// Load biometric data for a specific date
async function loadBiometricData(date) {
  if (!date) {
    date = new Date().toISOString().split('T')[0];
  }
  
  document.getElementById('biometric-date').value = date;
  
  try {
    const data = await PrimeAPI.json(`/api/attendance?date=${date}`);
    
    // Update KPIs
    document.getElementById('kpi-bio-daily').textContent = data.daily?.length || 0;
    document.getElementById('kpi-bio-punches').textContent = data.punches?.length || 0;
    document.getElementById('kpi-bio-unmapped').textContent = data.unmapped?.length || 0;
    document.getElementById('kpi-bio-sync').textContent = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    
    // Show unmapped alert if needed
    if (data.unmapped && data.unmapped.length > 0) {
      showUnmappedAlert(data.unmapped, data.employees);
    } else {
      document.getElementById('unmapped-alert').style.display = 'none';
    }
    
    // Render daily attendance
    renderBiometricDaily(data.daily || []);
    
    // Render raw punches
    renderBiometricPunches(data.punches || []);
    
  } catch (err) {
    showToast('فشل تحميل بيانات البصمة: ' + err.message, 'error');
  }
}

// Show unmapped employees alert
function showUnmappedAlert(unmapped, employees) {
  const alert = document.getElementById('unmapped-alert');
  const list = document.getElementById('unmapped-list');
  
  list.innerHTML = unmapped.map(u => `
    <button class="badge b-amber" style="cursor:pointer; padding:8px 14px;" 
            onclick="showMapEmployeeDialog('${u.zkteco_emp_code}', ${JSON.stringify(employees).replace(/"/g, '&quot;')})">
      كود ${u.zkteco_emp_code} (${u.punch_count} بصمة)
    </button>
  `).join('');
  
  alert.style.display = 'block';
}

// Render daily attendance summary
function renderBiometricDaily(daily) {
  const tbody = document.getElementById('tbody-bio-daily');

  if (!daily || daily.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state-cell">لا توجد بيانات حضور لهذا اليوم</td></tr>';
    return;
  }

  tbody.innerHTML = daily.map(row => {
    const statusBadge = row.status === 'present' ? 'b-green' :
                       row.status === 'late' ? 'b-amber' :
                       row.status === 'missing_out' ? 'b-amber' : 'b-red';
    const statusText = row.status === 'present' ? 'حاضر' :
                      row.status === 'late' ? 'متأخر' :
                      row.status === 'missing_out' ? 'ناقص خروج' : 'غائب';

    const bioNameDisplay = row.bio_name ? row.bio_name : '<span style="color:#999;">لم يتم المزامنة</span>';

    return `
      <tr>
        <td class="td-bold">${row.emp_code || '—'}</td>
        <td>${row.full_name_ar || '—'}</td>
        <td style="color:var(--prime-muted); font-size:11.5px;">${bioNameDisplay}</td>
        <td>${row.check_in || '—'}</td>
        <td>${row.check_out || '—'}</td>
        <td>${row.late_minutes || 0}</td>
        <td>${row.overtime_minutes || 0}</td>
        <td><span class="badge ${statusBadge}">${statusText}</span></td>
      </tr>
    `;
  }).join('');
}

// Render raw punches
function renderBiometricPunches(punches) {
  const tbody = document.getElementById('tbody-bio-punches');

  if (!punches || punches.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state-cell">لا توجد بصمات مسجلة</td></tr>';
    return;
  }

  tbody.innerHTML = punches.map(p => {
    const time = new Date(p.punch_time).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    const punchType = p.punch_state === 0 ? 'دخول' :
                     p.punch_state === 1 ? 'خروج' : 'تلقائي';
    const typeBadge = p.punch_state === 0 ? 'b-green' :
                     p.punch_state === 1 ? 'b-red' : 'b-gray';

    return `
      <tr>
        <td>${time}</td>
        <td class="td-bold">${p.zkteco_emp_code}</td>
        <td style="color:var(--prime-muted); font-size:11.5px;">${p.bio_name || '—'}</td>
        <td>${p.full_name_ar || '<span style="color:#C8332B;">غير مربوط</span>'}</td>
        <td><span class="badge ${typeBadge}">${punchType}</span></td>
        <td>${p.terminal_alias || '—'}</td>
      </tr>
    `;
  }).join('');
}

// Show map employee dialog
function showMapEmployeeDialog(zktecoCode, employees) {
  const employeeOptions = employees
    .filter(e => !e.zkteco_emp_code) // Only show unmapped employees
    .map(e => `<option value="${e.id}">${e.emp_code} - ${e.full_name_ar}</option>`)
    .join('');

  const bodyHtml = `
    <div class="field-grp">
      <label class="field-lbl">كود البصمة: <strong>${zktecoCode}</strong></label>
      <p style="font-size:12px; color:var(--prime-muted); margin-top:4px;">اختر الموظف المقابل لهذا الكود من جهاز البصمة:</p>
    </div>
    <div class="field-grp">
      <label class="field-lbl">الموظف</label>
      <select id="map-employee-select" class="ctrl-select" style="width:100%;">
        <option value="">اختر موظف...</option>
        ${employeeOptions}
      </select>
    </div>
  `;

  window.openModal({
    title: 'ربط كود البصمة بموظف',
    bodyHtml: bodyHtml,
    confirmText: 'ربط الآن',
    confirmClass: 'btn btn-green',
    onConfirm: async () => {
      const employeeId = document.getElementById('map-employee-select').value;
      if (!employeeId) {
        showToast('الرجاء اختيار موظف');
        return true; // Keep modal open
      }

      try {
        await window.PrimeAPI.json('/api/attendance/map', {
          method: 'POST',
          body: JSON.stringify({
            zkteco_emp_code: zktecoCode,
            employee_id: parseInt(employeeId)
          })
        });

        showToast('تم ربط الموظف بنجاح ✓');

        // Reload biometric data
        const date = document.getElementById('biometric-date').value;
        loadBiometricData(date);

        return false; // Close modal
      } catch (err) {
        showToast('فشل ربط الموظف: ' + err.message);
        return true; // Keep modal open
      }
    }
  });
}

// Submit employee mapping
async function submitEmployeeMapping(zktecoCode) {
  const employeeId = document.getElementById('map-employee-select').value;
  
  if (!employeeId) {
    showToast('الرجاء اختيار موظف', 'error');
    return;
  }
  
  try {
    await PrimeAPI.json('/api/attendance/map', {
      method: 'POST',
      body: JSON.stringify({
        zkteco_emp_code: zktecoCode,
        employee_id: parseInt(employeeId)
      })
    });
    
    showToast('تم ربط الموظف بنجاح ✓', 'success');
    closeModal();
    
    // Reload biometric data
    const date = document.getElementById('biometric-date').value;
    loadBiometricData(date);
    
  } catch (err) {
    showToast('فشل ربط الموظف: ' + err.message, 'error');
  }
}

// Initialize biometric view
function initBiometricView() {
  // Set today's date
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('biometric-date').value = today;
  
  // Load data
  loadBiometricData(today);
  
  // Setup refresh button
  document.getElementById('btn-refresh-biometric').onclick = () => {
    const date = document.getElementById('biometric-date').value;
    loadBiometricData(date);
  };
  
  // Setup date picker
  document.getElementById('biometric-date').onchange = (e) => {
    loadBiometricData(e.target.value);
  };
}

// Add to navigation handler
// In your existing nav button click handler, add:
// case 'view-biometric':
//   initBiometricView();
//   break;
