/* ============================================================================
   SITE DATA: the only file you need to edit.

   - Text sits between quotes. Keep the quotes and the comma after them.
   - To hide a link, a project or a certificate, set   enabled: false
   - To show it again, set                             enabled: true
   - Save the file and reload the page. Nothing else has to be run.
   - Optional: "node tools/build.mjs" also writes the text into the HTML files,
     which helps search engines and visitors without JavaScript.
   ============================================================================ */
window.SITE_DATA = {

  site: {
    // Address after publishing. Used for the preview picture in messengers. Run tools/build.mjs after changing it.
    url: 'https://2k1nder.github.io/bekzat-portfolio/',
    title: 'Bekzat Kairbulatov | Automation & Control Student, Almaty',
    description: 'PLC, SCADA and industrial networks. Internship at Intergas Central Asia, pump control on Siemens S7-1200, a GPA-16 concept model in SOLIDWORKS and an interactive 3D plant.'
  },

  person: {
    name: 'Bekzat Kairbulatov',
    headline: 'Automation & Control Student | PLC, SCADA & Industrial Networks',
    city: 'Almaty, Kazakhstan',
    study: 'KBTU, graduating May 2027',
    // first screen, one sentence about practical experience
    practice: 'Intern at Intergas Central Asia, summer 2026: set up Siemens S7 hardware and assisted with startup tests of two gas compressor units.',
    seeking: 'Looking for an internship in industrial or building automation.',
    summary: 'Fourth-year Automation and Control student at KBTU. During an internship at Intergas Central Asia I configured Siemens S7 hardware and assisted with compressor tests. My coursework and own projects cover pump control, SCADA screens, industrial protocols and network security.'
  },

  /* ---------- links ---------- */
  contacts: [
    { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/bekzat-kairbulatov-928291393/', enabled: true },
    { id: 'github',   label: 'GitHub',   url: 'https://github.com/2K1nder', enabled: true },
    { id: 'telegram', label: 'Telegram', url: 'https://t.me/bekz_322', enabled: true },
    // hh.kz: paste the public address of the resume here, then set enabled: true
    { id: 'hh',       label: 'hh.kz',    url: '', enabled: false }
  ],
  learning: [
    // switched on only after the public page opens without signing in
    { id: 'credly',    label: 'Credly',    url: 'https://www.credly.com/users/bekzat-kairbulatov.db81549f', note: 'Digital badges', enabled: false },
    { id: 'tryhackme', label: 'TryHackMe', url: 'https://tryhackme.com/p/Bekzat322', note: 'Two completed learning paths', enabled: true },
    { id: 'grabcad',   label: 'GrabCAD',   url: 'https://grabcad.com/bekzzz-1', note: 'CAD models', enabled: true }
  ],
  more: [
    { id: 'youtube',  label: 'YouTube',  url: 'https://www.youtube.com/@Vexryn-1', enabled: true },
    { id: 'tiktok',   label: 'TikTok',   url: 'https://www.tiktok.com/@automation_logic', enabled: true },
    { id: 'x',        label: 'X',        url: 'https://x.com/Beka05957519933', enabled: true },
    { id: 'reddit',   label: 'Reddit',   url: 'https://www.reddit.com/user/K1nder_322/', enabled: true },
    { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/bekzat.kairbolatov.7/', enabled: true }
  ],

  /* ---------- the 3D journey: three zones with three stops each ---------- */
  zones: [
    {
      id: 'experience', number: '01', name: 'Experience',
      line: 'Process Control Systems Engineering Intern at Intergas Central Asia. Uralsk, July and August 2026.',
      link: { label: 'Internship in the résumé', href: 'resume.html#experience' },
      note: 'The equipment in this scene is an illustration. It is not a copy of the station.',
      stops: [
        {
          id: 'siemens-plc', tag: '101', title: 'Siemens PLC setup',
          text: ['I configured Siemens S7 hardware and I/O modules in TIA Portal and ran PLC diagnostics during my internship in process control systems.'],
          link: { label: 'Internship details', href: 'resume.html#experience' }
        },
        {
          id: 'compressor-testing', tag: '102', title: 'Compressor testing',
          text: ['I assisted with functional tests and startup of two gas compressor units at 50% and 100% load. I also helped engineers inspect the units, the piping and the valves.'],
          control: 'load',
          link: { label: 'Internship details', href: 'resume.html#experience' }
        },
        {
          id: 'field-instruments', tag: '103', title: 'Field instruments & SCADA',
          text: ['I took part in sensor checks on site. I also studied the process control architecture, the SCADA operator workstations and the safety requirements for gas transport.'],
          link: { label: 'Internship details', href: 'resume.html#experience' }
        }
      ]
    },
    {
      id: 'projects', number: '02', name: 'Projects',
      line: 'Three works are on display here. The others are in the full catalogue.',
      link: { label: 'All projects', href: 'resume.html#projects' },
      stops: [
        {
          id: 'pump-control', tag: '201', title: 'Pump control',
          text: ['A team of four built pressure control for a two-pump water station on a Siemens S7-1200. I compared four PID settings in MATLAB. The selected one settles in 1.28 s with no overshoot in simulation.'],
          control: 'tuning',
          link: { label: 'Pump-control project', href: 'resume.html#s7-1200-pumping-station' }
        },
        {
          id: 'gpa-16', tag: '202', title: 'GPA-16 in SOLIDWORKS',
          text: ['My concept model of a gas compressor unit, 213 solid bodies. I built it to study how the turbine, compressor, piping and oil system fit together. Dimensions are approximate, and it does not reproduce the equipment from my internship.'],
          control: 'shell',
          link: { label: 'Rotate the full model', href: 'resume.html#gpa-16' }
        },
        {
          id: 'flow-watch', tag: '203', title: 'Flow Watch',
          text: ['A Python tool that sorts network traffic into six classes. It was 99.66% accurate on 409,746 test flows, yet only 34% of its web-attack alerts were correct. That gap is the main finding of the project.'],
          link: { label: 'Flow Watch results', href: 'resume.html#flow-watch' }
        }
      ]
    },
    {
      id: 'education', number: '03', name: 'Education',
      line: 'University, laboratory work in TIA Portal and security courses.',
      link: { label: 'Education in the résumé', href: 'resume.html#education' },
      stops: [
        {
          id: 'kbtu', tag: '301', title: 'KBTU',
          text: ['I study Automation and Control at Kazakh-British Technical University in Almaty and expect to graduate in May 2027. Coursework covers PLC programming, SCADA and HMI, process control, instrumentation and industrial networks.'],
          link: { label: 'Education details', href: 'resume.html#education' }
        },
        {
          id: 'plc-labs', tag: '302', title: 'PLC labs',
          text: ['Four TIA Portal labs: conveyor sorting, stepper positioning, a filling line and a multi-tank mixer. In the first one a load above 25 kg stops the line, and Reset works only after the weight drops. Try it here.'],
          control: 'heavy',
          link: { label: 'Four labs in detail', href: 'resume.html#process-control-labs' }
        },
        {
          id: 'cybersecurity', tag: '303', title: 'Cybersecurity training',
          text: ['Courses from OPSWAT Academy, Cisco and Packt cover security basics, security operations and the protection of industrial control systems. On TryHackMe I completed two paths, Pre Security and Cyber Security 101.'],
          profiles: ['tryhackme', 'credly'],
          link: { label: 'Courses and certificates', href: 'resume.html#certificates' }
        }
      ]
    }
  ],

  /* ---------- resume ---------- */
  experience: [
    {
      enabled: true,
      company: 'JSC Intergas Central Asia', place: 'Uralsk, West Kazakhstan Region', role: 'Process Control Systems Engineering Intern', dates: 'July – August 2026',
      points: [
        'Configured Siemens S7 PLC hardware and I/O modules in TIA Portal and performed PLC diagnostics.',
        'Assisted with functional testing and startup of two gas compressor units at 50% and 100% load.',
        'Helped engineers inspect compressor units, field instruments, piping and valves, and took part in sensor checks.',
        'Studied the process control architecture, SCADA operator workstations and industrial safety requirements for gas transportation.'
      ]
    }
    // To add another job, put a comma after the bracket above and copy the whole { ... } block.
  ],

  projects: [
    {
      id: 's7-1200-pumping-station', enabled: true, title: 'Pressure control for a two-pump water station',
      kind: 'simulation', status: 'Team coursework, simulation', year: 'KBTU, 2026, team of four',
      task: 'Keep the discharge pressure of a water pumping station near 4.5 bar with a duty pump and a standby pump.',
      part: 'I compared four PID settings in MATLAB.',
      tools: 'Siemens S7-1200 (CPU 1215C), TIA Portal, WinCC for a KTP700 panel, MATLAB and Simulink',
      checked: 'Simulated step responses against the project limits: rise time up to 1.5 s, settling up to 3 s, overshoot up to 5%. The selected PID settles in 1.28 s with 0% overshoot.',
      limits: 'The plant is a mathematical model, including inside the PLC program. Behaviour on a real station has not been established.',
      figure: 'pid',
      links: [{ label: 'Repository', url: 'https://github.com/2K1nder/s7-1200-pumping-station' }]
    },
    {
      id: 'gpa-16', enabled: true, title: 'GPA-16 gas compressor unit, concept model',
      kind: 'cad', status: 'CAD concept', year: 'SOLIDWORKS',
      task: 'Study how a containerised gas compressor unit is laid out: gas turbine, centrifugal compressor, piping, air intake, exhaust, oil system and fire protection.',
      part: 'I modelled the unit: 213 solid bodies.',
      tools: 'SOLIDWORKS',
      checked: 'Layout only: a cutaway view shows how the parts fit inside the enclosure.',
      limits: 'Dimensions are approximate. This is a study model, separate from the real compressor units I saw during the internship.',
      figure: 'gpa',
      links: []
    },
    {
      id: 'flow-watch', enabled: true, title: 'Flow Watch, network intrusion detection',
      kind: 'software', status: 'Software, tested on a public dataset', year: 'Repository name: ml-ids',
      task: 'Sort network flows into six classes and show suspicious ones in a review console, without touching the traffic.',
      part: 'My own project.',
      tools: 'Python, scikit-learn Random Forest, Scapy, SQLite, Streamlit, Docker',
      checked: 'CIC-IDS2017 dataset, 409,746 flows kept aside for testing: 99.66% accuracy, 87.43% macro F1, 0.39% false positives.',
      limits: 'Only 394 of 1,144 web-attack alerts were correct. The scores describe this dataset, not a live network.',
      figure: 'ids',
      links: [{ label: 'Repository', url: 'https://github.com/2K1nder/ml-ids' }]
    },
    {
      id: 'm241-pump-control', enabled: true, title: 'Single-pump control on Modicon M241',
      kind: 'simulation', status: 'Team coursework, simulated pump', year: 'KBTU, 2026, team of four',
      task: 'Connect a Schneider Electric M241 controller, an Altivar ATV630 drive and a Harmony operator panel, and record the signals in MATLAB.',
      part: 'I used MATLAB and OPC UA to analyse the recorded run of 160 samples.',
      tools: 'EcoStruxure Machine Expert, Modbus TCP, OPC UA, MATLAB',
      checked: 'Data exchange. The recorded run ends at 1.53 bar and 35 Hz with a setpoint of 2.50 bar, because the simulated pump was in manual mode.',
      limits: 'Automatic pressure tracking, the formal test tables and the independent emergency stop were not verified.',
      figure: 'm241',
      links: [{ label: 'Repository', url: 'https://github.com/2K1nder/m241-modbus-pump-control' }]
    },
    {
      id: 'process-control-labs', enabled: true, title: 'Four process control labs in TIA Portal',
      kind: 'simulation', status: 'Coursework, simulation', year: 'KBTU, 2026',
      task: 'Program a sorting conveyor, a stepper axis, a filling line and a multi-tank mixer for Siemens S7-1200.',
      part: 'Lab reports, PLC logic and WinCC screens.',
      tools: 'TIA Portal V21, S7-PLCSIM, WinCC RT Advanced, LAD, PROFINET',
      checked: 'Tests in S7-PLCSIM. A bag above 25 kg stops the conveyor and Reset is ignored until the weight drops. When pump feedback is lost, the mixer raises an alarm after 2 s and diverts the liquid to the emergency tank.',
      limits: 'The stepper program compiled and loaded, but the simulator does not confirm axis movement. That needs a real controller and drive.',
      links: [{ label: 'Repository', url: 'https://github.com/2K1nder/process-control-projects' }]
    },
    {
      id: 'socquest', enabled: true, title: 'SOCQuest, a training lab for security analysts',
      kind: 'software', status: 'Software, fictional data', year: 'Local web app',
      task: 'Practise a shift in a security operations centre: read alerts, pick evidence, write the incident report, get a score.',
      part: 'My own project.',
      tools: 'React, FastAPI, PostgreSQL 16, Docker, GitHub Actions',
      checked: '14 investigations with 88 synthetic events and 29 network flows. Automated tests cover grading, retries and simultaneous reports.',
      limits: 'It runs on your own computer with fictional records. It does not monitor real systems.',
      links: [{ label: 'Repository', url: 'https://github.com/2K1nder/SOCQuest' }]
    },
    {
      id: 'metadata-cleaner', enabled: true, title: 'MetadataCleaner',
      kind: 'software', status: 'Software, public web app', year: 'English and Russian',
      task: 'Show and remove hidden data such as location, author and dates from photos, documents, audio and video.',
      part: 'My own project.',
      tools: 'JavaScript, Node.js command line, WebView2 and Electron desktop apps',
      checked: 'After cleaning, each copy is scanned again. Automated tests cover file headers and sample files. Files stay on the device.',
      limits: 'It handles known metadata only and does not guarantee anonymity.',
      links: [{ label: 'Open the app', url: 'https://2k1nder.github.io/MetadataCleaner/' }, { label: 'Repository', url: 'https://github.com/2K1nder/MetadataCleaner' }]
    }
  ],

  education: {
    school: 'Kazakh-British Technical University (KBTU)', place: 'Almaty', degree: "Bachelor's degree, Automation and Control", dates: 'September 2023 – May 2027 (expected)',
    courses: ['PLC programming', 'SCADA and HMI', 'Process control', 'Instrumentation', 'Industrial networks']
  },

  // Names, issuers and dates are taken from the CV. Add  proof: 'https://...'  to turn a name into a link to the certificate.
  certificates: [
    { enabled: true, name: 'Cybersecurity Fundamentals Associate', by: 'OPSWAT Academy', date: 'October 2026' },
    { enabled: true, name: 'Siemens PLC and TIA Portal Essentials', by: 'Packt', date: 'September 2026' },
    { enabled: true, name: 'Advanced Programming with Ladder, FBD & Structured Text', by: 'Packt', date: 'September 2026' },
    { enabled: true, name: 'Securing Industrial Control & Safety Instrumented Systems', by: 'Packt', date: 'September 2026' },
    { enabled: true, name: 'Sensor Manufacturing and Process Control', by: 'University of Colorado Boulder', date: 'June 2026' },
    { enabled: true, name: 'Security Operations Center (SOC)', by: 'Cisco', date: 'May 2026' }
  ],
  inProgress: 'Cisco CCNA, in progress',

  skills: [
    { name: 'PLC programming', text: 'LAD, FBD, ST. Hardware setup and diagnostics.' },
    { name: 'Controllers and software', text: 'Siemens S7, TIA Portal, Modicon M241, EcoStruxure Machine Expert and Control Expert, CODESYS, Factory I/O' },
    { name: 'Process and instruments', text: 'Sensors, instruments and valves. Reading and drafting P&IDs. SCADA, HMI and DCS.' },
    { name: 'Networks', text: 'Industrial networks, Modbus TCP, OPC UA, PROFINET, Wireshark' },
    { name: 'CAD', text: 'Fusion 360 (intermediate), AutoCAD, AutoCAD Electrical, SOLIDWORKS (basic), Visio' },
    { name: 'Programming', text: 'Python, SQL, MATLAB, Git, Linux' }
  ],
  languages: 'Kazakh (native), Russian (fluent), English (B2)',

  footer: 'The 3D plant is an illustration. Project figures come from the public repositories linked above.'
};
