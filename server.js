const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const path = require('path');

console.log('[STARTUP] Loading SQLite');
const Database = require('better-sqlite3');
console.log('[STARTUP] SQLite loaded');

const app = express();
const PORT = Number(process.env.PORT || 5000);
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'roster.db');

console.log('[STARTUP] Opening database:', DB_PATH);
const db = new Database(DB_PATH);
console.log('[STARTUP] Database opened');

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

app.use(express.json());
app.use('/static', express.static(path.join(__dirname, 'static')));

function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS pods(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, lead TEXT);
    CREATE TABLE IF NOT EXISTS employees(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, role TEXT, pod_id INTEGER REFERENCES pods(id) ON DELETE SET NULL, active INTEGER DEFAULT 1, preferred_off TEXT DEFAULT 'Sunday');
    CREATE TABLE IF NOT EXISTS brands(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, description TEXT);
    CREATE TABLE IF NOT EXISTS processes(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL);
    CREATE TABLE IF NOT EXISTS assignments(id INTEGER PRIMARY KEY, employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE, brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE, process_id INTEGER NOT NULL REFERENCES processes(id) ON DELETE CASCADE, UNIQUE(employee_id,brand_id,process_id));
    CREATE TABLE IF NOT EXISTS rules(id INTEGER PRIMARY KEY, brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE, process_id INTEGER NOT NULL REFERENCES processes(id) ON DELETE CASCADE, operation TEXT DEFAULT '365', min_staff INTEGER DEFAULT 1, work_sundays INTEGER DEFAULT 1, work_holidays INTEGER DEFAULT 1, UNIQUE(brand_id,process_id));
    CREATE TABLE IF NOT EXISTS holidays(id INTEGER PRIMARY KEY, day TEXT UNIQUE NOT NULL, name TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS absences(id INTEGER PRIMARY KEY, employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE, start_date TEXT NOT NULL, end_date TEXT NOT NULL, kind TEXT, status TEXT DEFAULT 'Approved');
    CREATE TABLE IF NOT EXISTS roster(id INTEGER PRIMARY KEY, month TEXT UNIQUE NOT NULL, status TEXT DEFAULT 'Draft', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS shifts(id INTEGER PRIMARY KEY, roster_id INTEGER NOT NULL REFERENCES roster(id) ON DELETE CASCADE, day TEXT NOT NULL, employee_id INTEGER NOT NULL REFERENCES employees(id), brand_id INTEGER NOT NULL REFERENCES brands(id), process_id INTEGER NOT NULL REFERENCES processes(id), status TEXT DEFAULT 'Working', UNIQUE(roster_id,day,employee_id,brand_id,process_id));
  `);

  if (db.prepare('SELECT COUNT(*) n FROM employees').get().n) return;

  const podNames = ['North Pod', 'South Pod', 'Growth Pod', 'Care Pod', 'Special Projects'];
  const leads = ['Aarav Mehta', 'Diya Shah', 'Kabir Nair', 'Ananya Rao', 'Rohan Iyer'];

  const addPod = db.prepare('INSERT INTO pods(name,lead) VALUES(?,?)');
  podNames.forEach((n, i) => addPod.run(n, leads[i]));

  const podIds = db.prepare('SELECT id FROM pods ORDER BY id').all().map(x => x.id);

  const procNames = [
    'Customer Support',
    'Abandoned Cart Conversion',
    'Retention',
    'NDR Management',
    'Order Operations'
  ];

  const addProc = db.prepare('INSERT INTO processes(name) VALUES(?)');
  procNames.forEach(n => addProc.run(n));

  const procId = Object.fromEntries(
    db.prepare('SELECT id,name FROM processes').all().map(x => [x.name, x.id])
  );

  const brandNames = [
    'Aster & Co', 'Mira Living', 'UrbanNest', 'Glow Theory',
    'DailyDose', 'Petal Lane', 'Nourish Lab', 'WanderWear',
    'Casa Verde', 'PurePlay'
  ];

  const addBrand = db.prepare('INSERT INTO brands(name,description) VALUES(?,?)');
  brandNames.forEach(n => addBrand.run(n, 'Sample D2C brand'));

  const brandId = Object.fromEntries(
    db.prepare('SELECT id,name FROM brands').all().map(x => [x.name, x.id])
  );

  const names = [
    'Aditi Sharma', 'Vivaan Patel', 'Ishita Desai', 'Arjun Kapoor',
    'Meera Joshi', 'Reyansh Gupta', 'Saanvi Rao', 'Advait Kulkarni',
    'Anaya Singh', 'Krish Malhotra', 'Sara Khan', 'Dhruv Shah',
    'Myra Nair', 'Ibrahim Sheikh', 'Kiara Mehta', 'Ayaan Verma',
    'Tara Iyer', 'Neil Thomas', 'Riya Menon', 'Veer Chawla',
    'Zoya Merchant', 'Arnav Das', 'Diya Kulkarni', 'Kabir Sethi',
    'Anvi Bhat', 'Rudra Jain', 'Mahi Kapoor', 'Om Prakash',
    'Siya Reddy', 'Yash Arora', 'Navya Pillai', 'Rehan Ali',
    'Pihu Ghosh', 'Aarav Joshi', 'Aisha Fernandes', 'Kian Dutta'
  ];

  const addEmp = db.prepare(
    'INSERT INTO employees(name,email,role,pod_id,preferred_off) VALUES(?,?,?,?,?)'
  );

  const empIds = names.map((n, i) =>
    addEmp.run(
      n,
      n.toLowerCase().replace(/ /g, '.') + '@example.com',
      'Operations Executive',
      podIds[i % 5],
      ['Sunday', 'Saturday', 'Monday'][i % 3]
    ).lastInsertRowid
  );

  const addAssignment = db.prepare(
    'INSERT INTO assignments(employee_id,brand_id,process_id) VALUES(?,?,?)'
  );

  const addRule = db.prepare(
    'INSERT INTO rules(brand_id,process_id,operation,min_staff,work_sundays,work_holidays) VALUES(?,?,?,?,?,?)'
  );

  brandNames.forEach((brand, i) => {
    if (i < 8) {
      const count = i % 2 === 0 ? 3 : 2;

      procNames.slice(0, count).forEach(p => {
        addAssignment.run(empIds[i], brandId[brand], procId[p]);

        addRule.run(
          brandId[brand],
          procId[p],
          i % 3 === 0 ? '365' : 'sun_off',
          1,
          i % 3 === 0 ? 1 : 0,
          i % 4 === 0 ? 1 : 0
        );
      });
    } else {
      const workers = empIds.slice(8 + (i - 8) * 3, 11 + (i - 8) * 3);

      [
        ['Customer Support', workers[0]],
        ['Abandoned Cart Conversion', workers[1]],
        ['NDR Management', workers[2]],
        ['Customer Support', workers[1]]
      ].forEach(([p, e]) => {
        addAssignment.run(e, brandId[brand], procId[p]);
      });

      ['Customer Support', 'Abandoned Cart Conversion', 'NDR Management'].forEach(p => {
        addRule.run(
          brandId[brand],
          procId[p],
          p === 'Customer Support' ? '365' : 'sun_off',
          1,
          p === 'Customer Support' ? 1 : 0,
          0
        );
      });
    }
  });
}

const rows = (sql, params = []) => db.prepare(sql).all(...params);

function validate(month) {
  const roster = db.prepare('SELECT id FROM roster WHERE month=?').get(month);

  if (!roster) {
    return {
      issues: [],
      summary: { critical: 0, warnings: 0, covered: 0, required: 0, coverage_pct: 100 }
    };
  }

  const issues = [];
  let required = 0;
  let covered = 0;

  const [year, mon] = month.split('-').map(Number);
  const days = new Date(year, mon, 0).getDate();

  const rules = rows(
    'SELECT rules.*,brands.name brand,processes.name process FROM rules JOIN brands ON brands.id=rules.brand_id JOIN processes ON processes.id=rules.process_id'
  );

  const holidaySet = new Set(rows('SELECT day FROM holidays').map(x => x.day));

  for (const rule of rules) {
    for (let n = 1; n <= days; n++) {
      const day = `${month}-${String(n).padStart(2, '0')}`;
      const dow = new Date(year, mon - 1, n).getDay();

      if ((dow === 0 && !rule.work_sundays) ||
          (holidaySet.has(day) && !rule.work_holidays)) continue;

      required += rule.min_staff;

      const count = db.prepare(
        "SELECT COUNT(DISTINCT employee_id) n FROM shifts WHERE roster_id=? AND day=? AND brand_id=? AND process_id=? AND status='Working'"
      ).get(roster.id, day, rule.brand_id, rule.process_id).n;

      covered += Math.min(count, rule.min_staff);

      if (count < rule.min_staff) {
        issues.push({
          severity: 'critical',
          date: day,
          brand: rule.brand,
          process: rule.process,
          message: `Needs ${rule.min_staff} staff; only ${count} scheduled.`
        });
      }
    }
  }

  const overlaps = rows(
    "SELECT day,employee_id,COUNT(*) n FROM shifts WHERE roster_id=? AND status='Working' GROUP BY day,employee_id HAVING COUNT(*)>1",
    [roster.id]
  );

  for (const x of overlaps) {
    const emp = db.prepare('SELECT name FROM employees WHERE id=?').get(x.employee_id);

    issues.push({
      severity: 'warning',
      date: x.day,
      employee: emp.name,
      message: `${emp.name} has ${x.n} assignments on the same day; confirm workload/shift compatibility.`
    });
  }

  const critical = issues.filter(x => x.severity === 'critical').length;

  return {
    issues,
    summary: {
      critical,
      warnings: issues.length - critical,
      covered,
      required,
      coverage_pct: required ? Math.round(covered / required * 100) : 100
    }
  };
}

function generate(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) {
    throw new Error('Month must be in YYYY-MM format.');
  }

  const [year, mon] = month.split('-').map(Number);
  const days = new Date(year, mon, 0).getDate();

  db.prepare("INSERT OR IGNORE INTO roster(month,status) VALUES(?,'Draft')").run(month);

  const rid = db.prepare('SELECT id FROM roster WHERE month=?').get(month).id;

  db.prepare('DELETE FROM shifts WHERE roster_id=?').run(rid);

  const assignments = rows(
    'SELECT assignments.*,employees.name,employees.preferred_off FROM assignments JOIN employees ON employees.id=assignments.employee_id WHERE employees.active=1 ORDER BY employees.id'
  );

  const rules = rows('SELECT * FROM rules');
  const holidays = new Set(rows('SELECT day FROM holidays').map(x => x.day));
  const absences = rows("SELECT * FROM absences WHERE status='Approved'");

  const insert = db.prepare(
    "INSERT OR IGNORE INTO shifts(roster_id,day,employee_id,brand_id,process_id,status) VALUES(?,?,?,?,?,'Working')"
  );

  const byScarcity = (a, b) =>
    assignments.filter(x => x.brand_id === a.brand_id && x.process_id === a.process_id).length -
    assignments.filter(x => x.brand_id === b.brand_id && x.process_id === b.process_id).length;

  const transaction = db.transaction(() => {
    for (let n = 1; n <= days; n++) {
      const day = `${month}-${String(n).padStart(2, '0')}`;
      const dow = new Date(year, mon - 1, n).getDay();
      const dateObj = new Date(year, mon - 1, n);

      const reqs = rules
        .filter(r => !((dow === 0 && !r.work_sundays) ||
          (holidays.has(day) && !r.work_holidays)))
        .sort(byScarcity);

      const used = new Set();

      for (const rule of reqs) {
        const candidates = assignments.filter(
          a => a.brand_id === rule.brand_id &&
               a.process_id === rule.process_id &&
               !used.has(a.employee_id)
        );

        const eligible = candidates.filter(
          a => !absences.some(
            x => x.employee_id === a.employee_id &&
                 x.start_date <= day &&
                 x.end_date >= day
          )
        );

        eligible.sort((a, b) =>
          Number(a.preferred_off === dateObj.toLocaleDateString('en-US', { weekday: 'long' })) -
          Number(b.preferred_off === dateObj.toLocaleDateString('en-US', { weekday: 'long' })) ||
          a.employee_id - b.employee_id
        );

        eligible.slice(0, rule.min_staff).forEach(a => {
          insert.run(rid, day, a.employee_id, rule.brand_id, rule.process_id);
          used.add(a.employee_id);
        });
      }
    }
  });

  transaction();
  return validate(month);
}

app.get('/', (req, res) =>
  res.sendFile(path.join(__dirname, 'static', 'index.html'))
);

app.get('/api/overview', (req, res) => res.json({
  employees: rows('SELECT COUNT(*) n FROM employees')[0].n,
  brands: rows('SELECT COUNT(*) n FROM brands')[0].n,
  processes: rows('SELECT COUNT(*) n FROM processes')[0].n,
  pods: rows('SELECT COUNT(*) n FROM pods')[0].n,
  assignments: rows('SELECT COUNT(*) n FROM assignments')[0].n,
  months: rows('SELECT month,status FROM roster ORDER BY month DESC')
}));

app.get('/api/data', (req, res) => res.json({
  employees: rows('SELECT employees.*,pods.name pod FROM employees LEFT JOIN pods ON pods.id=employees.pod_id ORDER BY employees.name'),
  brands: rows('SELECT * FROM brands'),
  processes: rows('SELECT * FROM processes'),
  pods: rows('SELECT * FROM pods'),
  assignments: rows('SELECT assignments.id,employees.name employee,brands.name brand,processes.name process,assignments.employee_id,assignments.brand_id,assignments.process_id FROM assignments JOIN employees ON employees.id=assignments.employee_id JOIN brands ON brands.id=assignments.brand_id JOIN processes ON processes.id=assignments.process_id'),
  rules: rows('SELECT rules.*,brands.name brand,processes.name process FROM rules JOIN brands ON brands.id=rules.brand_id JOIN processes ON processes.id=rules.process_id'),
  holidays: rows('SELECT * FROM holidays'),
  absences: rows('SELECT absences.*,employees.name employee FROM absences JOIN employees ON employees.id=absences.employee_id')
}));

const createConfig = {
  employees: ['name,email,role,pod_id,preferred_off', 'employees'],
  brands: ['name,description', 'brands'],
  processes: ['name', 'processes'],
  pods: ['name,lead', 'pods'],
  holidays: ['day,name', 'holidays'],
  absences: ['employee_id,start_date,end_date,kind,status', 'absences'],
  assignments: ['employee_id,brand_id,process_id', 'assignments'],
  rules: ['brand_id,process_id,operation,min_staff,work_sundays,work_holidays', 'rules']
};

app.post('/api/generate', (req, res) => {
  try {
    res.json(generate(req.body.month));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/:kind', (req, res) => {
  const cfg = createConfig[req.params.kind];

  if (!cfg) {
    return res.status(404).json({ error: 'Unknown resource' });
  }

  const [cols, table] = cfg;
  const fields = cols.split(',');
  const vals = fields.map(k => req.body[k] ?? null);

  try {
    const result = db.prepare(
      `INSERT INTO ${table}(${cols}) VALUES(${fields.map(() => '?').join(',')})`
    ).run(...vals);

    res.json({ id: Number(result.lastInsertRowid) });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

const editable = new Set(
  'name email role pod_id preferred_off description lead day employee_id start_date end_date kind status brand_id process_id operation min_staff work_sundays work_holidays active'.split(' ')
);

app.route('/api/:kind/:id')
  .put((req, res) => {
    const cfg = createConfig[req.params.kind];

    if (!cfg) {
      return res.status(404).json({ error: 'Unknown resource' });
    }

    const table = cfg[1];
    const fields = Object.keys(req.body).filter(k => editable.has(k));

    if (!fields.length) {
      return res.status(400).json({ error: 'No editable fields' });
    }

    try {
      db.prepare(
        `UPDATE ${table} SET ${fields.map(k => `${k}=?`).join(',')} WHERE id=?`
      ).run(...fields.map(k => req.body[k]), Number(req.params.id));

      res.json({ ok: true });
    } catch (e) {
      res.status(400).json({ error: e.message });
    }
  })
  .delete((req, res) => {
    const cfg = createConfig[req.params.kind];

    if (!cfg) {
      return res.status(404).json({ error: 'Unknown resource' });
    }

    try {
      db.prepare(`DELETE FROM ${cfg[1]} WHERE id=?`).run(Number(req.params.id));
      res.json({ ok: true });
    } catch (e) {
      res.status(400).json({ error: e.message });
    }
  });

app.get('/api/validate/:month', (req, res) =>
  res.json(validate(req.params.month))
);

app.get('/api/roster/:month', (req, res) => {
  const r = db.prepare('SELECT * FROM roster WHERE month=?').get(req.params.month);

  if (!r) return res.json({ shifts: [], status: 'Not generated' });

  const shifts = rows(
    'SELECT shifts.*,employees.name employee,brands.name brand,processes.name process,pods.name pod FROM shifts JOIN employees ON employees.id=shifts.employee_id JOIN brands ON brands.id=shifts.brand_id JOIN processes ON processes.id=shifts.process_id LEFT JOIN pods ON pods.id=employees.pod_id WHERE roster_id=? ORDER BY day,brand,process,employee',
    [r.id]
  );

  res.json({ shifts, status: r.status });
});

app.patch('/api/shift/:id', (req, res) => {
  const shift = db.prepare('SELECT * FROM shifts WHERE id=?').get(Number(req.params.id));

  if (!shift) return res.status(404).json({ error: 'Shift not found' });

  const fields = ['status', 'employee_id'].filter(k => req.body[k] !== undefined);

  if (!fields.length) {
    return res.status(400).json({ error: 'No changes provided' });
  }

  if (req.body.employee_id !== undefined) {
    const employee = db.prepare('SELECT active FROM employees WHERE id=?')
      .get(Number(req.body.employee_id));

    const allocation = db.prepare(
      'SELECT id FROM assignments WHERE employee_id=? AND brand_id=? AND process_id=?'
    ).get(Number(req.body.employee_id), shift.brand_id, shift.process_id);

    if (!employee || !employee.active || !allocation) {
      return res.status(400).json({
        error: 'Choose an active employee allocated to this brand and process.'
      });
    }
  }

  try {
    db.prepare(
      `UPDATE shifts SET ${fields.map(k => `${k}=?`).join(',')} WHERE id=?`
    ).run(
      ...fields.map(k => k === 'employee_id' ? Number(req.body[k]) : req.body[k]),
      Number(req.params.id)
    );

    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/publish/:month', (req, res) => {
  const exists = db.prepare('SELECT id FROM roster WHERE month=?').get(req.params.month);

  if (!exists) {
    return res.status(404).json({ error: 'Generate the roster before publishing.' });
  }

  const report = validate(req.params.month);

  if (report.summary.critical) {
    return res.status(409).json({
      error: 'Resolve critical coverage gaps before publishing.',
      report
    });
  }

  db.prepare("UPDATE roster SET status='Published' WHERE month=?").run(req.params.month);
  res.json({ ok: true });
});

app.get('/api/export/:month', (req, res) => {
  const r = db.prepare('SELECT id FROM roster WHERE month=?').get(req.params.month);

  if (!r) return res.status(404).send('Roster not found');

  const data = rows(
    'SELECT shifts.day,employees.name employee,pods.name pod,brands.name brand,processes.name process,shifts.status FROM shifts JOIN employees ON employees.id=shifts.employee_id LEFT JOIN pods ON pods.id=employees.pod_id JOIN brands ON brands.id=shifts.brand_id JOIN processes ON processes.id=shifts.process_id WHERE roster_id=? ORDER BY day,brand,process',
    [r.id]
  );

  const cols = ['Date', 'Employee', 'Pod', 'Brand', 'Process', 'Status'];

  const csv = [cols, ...data.map(x => [
    x.day, x.employee, x.pod, x.brand, x.process, x.status
  ])]
    .map(row => row.map(v =>
      '"' + String(v ?? '').replace(/"/g, '""') + '"'
    ).join(','))
    .join('\r\n');

  res.type('text/csv').attachment(`roster-${req.params.month}.csv`).send(csv);
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

console.log('[STARTUP] Initialising database');
initDb();
console.log('[STARTUP] Database initialised');

app.listen(PORT, '0.0.0.0', () =>
  console.log(`[STARTUP] Smart Roster Management System listening on port ${PORT}`)
);