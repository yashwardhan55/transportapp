/* js/main.js
   Simple client-side app logic for demo.
   Uses sessionStorage for 'logged-in role' and localStorage for data persistence.
*/

// ---------- Helpers ----------
function ensureRole(expectedRole) {
  const role = sessionStorage.getItem('role');
  if (!role) {
    // not logged in
    alert('You are not logged in. Redirecting to login page.');
    location.href = 'index.html';
    return;
  }
  if (expectedRole && role !== expectedRole) {
    alert('Access forbidden for this role. Redirecting to login.');
    location.href = 'index.html';
    return;
  }
}

function getData(key, fallback){
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch(e){
    return fallback;
  }
}
function setData(key, val){
  localStorage.setItem(key, JSON.stringify(val));
}

// ---------- Initialize sample data ----------
function initSampleData(){
  // buses
  if(!localStorage.getItem('buses')){
    const buses = [
      { busNo: 'C-12', route: 'South Gate → College', driver: 'Rajesh Kumar', contact: '+91 9876500001', capacity: 40, status: 'Active' },
      { busNo: 'C-09', route: 'North → College', driver: 'Deepak Sharma', contact: '+91 9876500002', capacity: 35, status: 'Maintenance' },
      { busNo: 'C-05', route: 'East Colony → College', driver: 'Asha Verma', contact: '+91 9876500003', capacity: 30, status: 'Active' }
    ];
    setData('buses', buses);
  }

  // drivers
  if(!localStorage.getItem('drivers')){
    const drivers = [
      { name: 'Rajesh Kumar', phone: '+91 9876500001', assigned: 'C-12' },
      { name: 'Deepak Sharma', phone: '+91 9876500002', assigned: 'C-09' },
      { name: 'Asha Verma', phone: '+91 9876500003', assigned: 'C-05' }
    ];
    setData('drivers', drivers);
  }

  // announcements
  if(!localStorage.getItem('announcements')){
    setData('announcements', [
      '1 Nov: Bus C-09 will be under maintenance — route merged with C-12.',
      '15 Oct: New evening shuttle added for library hours.'
    ]);
  }

  // applications (student apply/remove requests)
  if(!localStorage.getItem('applications')){
    setData('applications', []); // each: {id, type:'apply'|'remove', name, roll, route/bus, notes, status:'pending'|'approved'|'rejected', createdAt}
  }
}

// ---------- Shared UI bindings ----------
document.addEventListener('DOMContentLoaded', function(){
  // Logout buttons
  const logout = document.getElementById('logoutBtn');
  if(logout) logout.addEventListener('click', () => { sessionStorage.clear(); location.href = 'index.html';});
  const logoutAdmin = document.getElementById('logoutBtnAdmin');
  if(logoutAdmin) logoutAdmin.addEventListener('click', () => { sessionStorage.clear(); location.href = 'index.html'; });

  // Sidebar navigation switching (for pages using same pattern)
  document.querySelectorAll('.sidebar .menu a').forEach(a=>{
    a.addEventListener('click', function(e){
      e.preventDefault();
      const tab = this.dataset.tab;
      document.querySelectorAll('.sidebar .menu a').forEach(x => x.classList.remove('active'));
      this.classList.add('active');
      document.querySelectorAll('.tab').forEach(t => t.style.display = 'none');
      const target = document.getElementById(tab);
      if(target) target.style.display = 'block';
      // small extra: when switching, if student, refresh some content
      if(typeof refreshStudentUI === 'function') refreshStudentUI();
      if(typeof refreshAdminUI === 'function') refreshAdminUI();
    });
  });
});

// ---------- Student page logic ----------
function bindStudentUI(){
  // show welcome and userId
  const userId = sessionStorage.getItem('userId') || 'Student';
  const welcome = document.getElementById('welcomeSub');
  if(welcome) welcome.textContent = `Welcome, ${userId}`;

  // populate announcements
  const ann = getData('announcements', []);
  const annList = document.getElementById('annList');
  if(annList){
    annList.innerHTML = ann.map(a => `<li>${a}</li>`).join('');
  }

  // populate route dropdown
  const routeSelect = document.getElementById('apply_route');
  if(routeSelect){
    const buses = getData('buses', []);
    routeSelect.innerHTML = buses.map(b => `<option value="${b.route}">${b.route} (${b.busNo})</option>`).join('');
  }

  // Pre-fill roll (if set in session)
  const roll = sessionStorage.getItem('userId') || '';
  const applyRoll = document.getElementById('apply_roll');
  if(applyRoll) applyRoll.value = roll;
  const removeRoll = document.getElementById('remove_roll');
  if(removeRoll) removeRoll.value = roll;

  // Assigned bus mock: we'll assume first bus for demo
  const assigned = getData('assigned', null);
  const assignedBus = assigned || { busNo: 'C-12', route: 'South Gate → College', driver: 'Rajesh Kumar', contact: '+91 9876500001', eta: '08:05 AM', passStatus: 'Paid', passExpiry:'31-Dec-2025' };
  document.getElementById('assignedBus').innerHTML = `<strong>${assignedBus.busNo}</strong>`;
  document.getElementById('assignedRoute').textContent = assignedBus.route;
  document.getElementById('passStatus').textContent = assignedBus.passStatus;
  document.getElementById('passExpiry').textContent = `Valid until: ${assignedBus.passExpiry}`;

  // info table
  document.getElementById('info_bus').textContent = assignedBus.busNo;
  document.getElementById('info_route').textContent = assignedBus.route;
  document.getElementById('info_driver').textContent = assignedBus.driver;
  document.getElementById('info_driver_contact').textContent = assignedBus.contact;
  document.getElementById('info_eta').textContent = assignedBus.eta;

  // Applications history
  refreshStudentUI();

  // form bindings
  const applyForm = document.getElementById('applyForm');
  if(applyForm){
    document.getElementById('applySubmit').addEventListener('click', function(){
      const name = document.getElementById('apply_name').value.trim();
      const roll = document.getElementById('apply_roll').value.trim();
      const route = document.getElementById('apply_route').value;
      const notes = document.getElementById('apply_notes').value.trim();
      if(!name || !roll) { alert('Please fill name and roll'); return; }
      const apps = getData('applications', []);
      const id = 'app_' + Date.now();
      apps.push({ id, type: 'apply', name, roll, route, notes, status: 'pending', createdAt: new Date().toISOString() });
      setData('applications', apps);
      alert('Application submitted — visible to Admin under Applications.');
      applyForm.reset();
      refreshStudentUI();
      refreshAdminUI();
    });
    document.getElementById('applyReset').addEventListener('click', function(e){ e.preventDefault(); applyForm.reset(); });
  }

  const removeForm = document.getElementById('removeForm');
  if(removeForm){
    document.getElementById('removeSubmit').addEventListener('click', function(){
      const name = document.getElementById('remove_name').value.trim();
      const roll = document.getElementById('remove_roll').value.trim();
      const bus = document.getElementById('remove_bus').value.trim();
      const reason = document.getElementById('remove_reason').value.trim();
      if(!name || !roll || !bus) { alert('Please fill required fields'); return; }
      const apps = getData('applications', []);
      const id = 'app_' + Date.now();
      apps.push({ id, type: 'remove', name, roll, bus, reason, status: 'pending', createdAt: new Date().toISOString() });
      setData('applications', apps);
      alert('Removal request submitted — visible to Admin under Applications.');
      removeForm.reset();
      refreshStudentUI();
      refreshAdminUI();
    });
    document.getElementById('removeReset').addEventListener('click', function(e){ e.preventDefault(); removeForm.reset(); });
  }
}

// Refresh student's "My Applications" list
function refreshStudentUI(){
  const userId = sessionStorage.getItem('userId') || '';
  const apps = getData('applications', []);
  const my = apps.filter(a => a.roll === userId || a.name === userId); // best-effort match
  const container = document.getElementById('myAppsList');
  if(container){
    if(my.length === 0) container.innerHTML = '<p class="muted">No applications submitted yet.</p>';
    else {
      container.innerHTML = my.map(a => {
        const when = new Date(a.createdAt).toLocaleString();
        return `<div class="card small">
          <strong>${a.type === 'apply' ? 'Apply for Bus' : 'Removal Request'}</strong>
          <p><strong>Status:</strong> ${a.status}</p>
          <p><strong>Details:</strong> ${a.route || a.bus || ''} ${a.notes || a.reason || ''}</p>
          <p class="muted" style="font-size:.85rem">${when}</p>
        </div>`;
      }).join('');
    }
  }
}

// ---------- Admin page logic ----------
function bindAdminUI(){
  refreshAdminUI();

  // Add Bus modal
  const modal = document.getElementById('modal');
  const addBtn = document.getElementById('addBusBtn');
  if(addBtn){
    addBtn.addEventListener('click', () => {
      showModal();
    });
  }
  const modalCancel = document.getElementById('modalCancel');
  const modalSave = document.getElementById('modalSave');
  if(modalCancel) modalCancel.addEventListener('click', hideModal);
  if(modalSave) modalSave.addEventListener('click', function(){
    const busNo = document.getElementById('modal_busno').value.trim();
    const route = document.getElementById('modal_route').value.trim();
    const driver = document.getElementById('modal_driver').value.trim();
    const capacity = Number(document.getElementById('modal_capacity').value) || 0;
    if(!busNo || !route) { alert('Bus No and Route required'); return; }
    const buses = getData('buses', []);
    buses.push({ busNo, route, driver: driver || '—', contact: '—', capacity, status: 'Active' });
    setData('buses', buses);
    hideModal();
    refreshAdminUI();
    alert('Bus added successfully.');
  });
}

function showModal(){
  const modal = document.getElementById('modal');
  if(modal) modal.style.display = 'flex';
}
function hideModal(){
  const modal = document.getElementById('modal');
  if(modal) modal.style.display = 'none';
  // clear fields
  ['modal_busno','modal_route','modal_driver','modal_capacity'].forEach(id => {
    const el = document.getElementById(id); if(el) el.value = '';
  });
}

function refreshAdminUI(){
  // stats
  const buses = getData('buses', []);
  const drivers = getData('drivers', []);
  const apps = getData('applications', []);
  document.getElementById('statBuses').textContent = buses.length;
  document.getElementById('statDrivers').textContent = drivers.length;
  const pending = apps.filter(a => a.status === 'pending').length;
  document.getElementById('statPending').textContent = pending;

  // requests list
  const requestsList = document.getElementById('requestsList');
  if(requestsList){
    if(apps.length === 0) requestsList.innerHTML = '<p class="muted">No applications.</p>';
    else {
      requestsList.innerHTML = apps.map(a => {
        const when = new Date(a.createdAt).toLocaleString();
        if(a.type === 'apply'){
          return `<div class="card small">
            <strong>Apply — ${a.name} (${a.roll})</strong>
            <p><strong>Route:</strong> ${a.route}</p>
            <p><strong>Status:</strong> ${a.status}</p>
            <p class="muted">${when}</p>
            <div style="margin-top:8px">
              <button class="btn tiny" onclick="adminHandleApp('${a.id}','approve')">Approve</button>
              <button class="btn tiny ghost" onclick="adminHandleApp('${a.id}','reject')">Reject</button>
            </div>
          </div>`;
        } else {
          return `<div class="card small">
            <strong>Remove — ${a.name} (${a.roll})</strong>
            <p><strong>Bus:</strong> ${a.bus}</p>
            <p><strong>Reason:</strong> ${a.reason || ''}</p>
            <p><strong>Status:</strong> ${a.status}</p>
            <p class="muted">${when}</p>
            <div style="margin-top:8px">
              <button class="btn tiny" onclick="adminHandleApp('${a.id}','approve')">Approve</button>
              <button class="btn tiny ghost" onclick="adminHandleApp('${a.id}','reject')">Reject</button>
            </div>
          </div>`;
        }
      }).join('');
    }
  }

  // buses table
  const tbody = document.querySelector('#busesTable tbody');
  if(tbody){
    tbody.innerHTML = buses.map(b => `<tr>
      <td>${b.busNo}</td><td>${b.route}</td><td>${b.driver || '—'}</td><td>${b.capacity || '—'}</td>
      <td>
        <button class="btn tiny" onclick="adminEditBus('${b.busNo}')">Edit</button>
        <button class="btn tiny ghost" onclick="adminRemoveBus('${b.busNo}')">Remove</button>
      </td>
    </tr>`).join('');
  }

  // drivers list
  const driversList = document.getElementById('driversList');
  if(driversList){
    if(drivers.length === 0) driversList.innerHTML = '<p class="muted">No drivers added.</p>';
    else driversList.innerHTML = drivers.map(d => `<div class="card small"><strong>${d.name}</strong><p>Phone: ${d.phone}</p><p>Assigned: ${d.assigned}</p></div>`).join('');
  }
}

// Admin action handlers
function adminHandleApp(id, action){
  const apps = getData('applications', []);
  const idx = apps.findIndex(a => a.id === id);
  if(idx === -1) return alert('Application not found');
  if(action === 'approve'){
    apps[idx].status = 'approved';
    // If it's an 'apply' type, optionally add to buses list (simulate seat allocation)
    if(apps[idx].type === 'apply'){
      // choose bus with matching route (first match)
      const buses = getData('buses', []);
      const match = buses.find(b => b.route === apps[idx].route);
      if(match){
        // in a real app we'd add student to passenger list. Here we just notify.
      } else {
        // no bus on that route, admin may add bus separately
      }
    } else if(apps[idx].type === 'remove'){
      // for remove — we can mark student's assigned removed (no real assigned list here)
    }
    setData('applications', apps);
    alert('Application approved.');
  } else {
    apps[idx].status = 'rejected';
    setData('applications', apps);
    alert('Application rejected.');
  }
  refreshAdminUI();
  refreshStudentUI();
}

function adminRemoveBus(busNo){
  if(!confirm('Remove bus ' + busNo + ' ?')) return;
  let buses = getData('buses', []);
  buses = buses.filter(b => b.busNo !== busNo);
  setData('buses', buses);
  refreshAdminUI();
  alert('Bus removed.');
}
function adminEditBus(busNo){
  alert('Edit UI not implemented in demo. Use Add Bus to add a new one or remove then re-add.');
}

// ---------- Expose some functions to global (used in inline onclick) ----------
window.adminHandleApp = adminHandleApp;
window.adminRemoveBus = adminRemoveBus;
window.adminEditBus = adminEditBus;
window.refreshAdminUI = refreshAdminUI;
window.refreshStudentUI = refreshStudentUI;
window.initSampleData = initSampleData;
