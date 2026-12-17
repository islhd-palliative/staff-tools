// Site roster data for the cover-style Today and Week pages.
// Everything here is hand-maintained roster content. Sources are noted on each block.
// Dates are local 'YYYY-MM-DD' strings throughout.

// First names shown in site cells, by staff code.
export const FIRST_NAMES = {
  BT: 'Ben', AL: 'Angela', GB: 'Greg', RW: 'Ron', HY: 'Helen', MK: 'Muoi',
  LS: 'Luke', SR: 'Steph', Fadz: 'Fadz'
};

// Initials used in the month view, by first name as shown in site cells.
export const INITIALS = {
  Ben: 'BT', Angela: 'AL', Greg: 'GB', Ron: 'RW', Helen: 'HY', Muoi: 'MK',
  Luke: 'LS', Steph: 'SR', Fadz: 'FB'
};

// Surnames for the on-call card (trainees are not in data.json's staff list).
export const ONCALL_NAMES = {
  BT: 'Dr Thomas', AL: 'Dr Lo', GB: 'Dr Barclay', RW: 'Dr Wai', HY: 'Dr Yourlo',
  MK: 'Dr Khou', LS: 'Dr Scarborough', SR: 'Dr Robinson', Fadz: 'Dr Wan Bahrum',
  MP: 'Dr Petersen', PL: 'Dr Loui', DS: 'Dr Sellers'
};

// Rows, in display order. 'optional' rows are hidden on days when they are empty.
export const ROWS = [
  { key: 'pcu',         label: 'PCU (Bulli)',             cls: 'row-pcu' },
  { key: 'comm',        label: 'Community',               cls: 'row-comm' },
  { key: 'clinic',      label: 'Clinic (Dapto)',          cls: 'row-clinic' },
  { key: 'twh',         label: 'Consults (Wollongong)',   cls: 'row-twh' },
  { key: 'shh',         label: 'Consults (Shellharbour)', cls: 'row-shh' },
  { key: 'sthHosp',     label: 'Consults (Shoalhaven)',   cls: 'row-sth' },
  { key: 'sthComm',     label: 'Community (Shoalhaven)',  cls: 'row-sthc' },
  { key: 'clinicNowra', label: 'Clinic (Nowra)',          cls: 'row-clinic' },
  { key: 'support',     label: 'Support / Advice',        cls: 'row-supp', optional: true }
];

// Weekly models. Each person maps day-of-week (1 = Mon ... 5 = Fri) to a row key.
// 'cover' is what shows where no consultant is on site.
// A model with from: null is held back and never used.
export const MODELS = [
  {
    id: 'nov2026',
    label: 'November 2026 weekly model',
    from: '2026-11-02',
    // Source: roster_november_2026.pdf, as already used by today.html.
    people: {
      BT:   { 1: 'pcu', 3: 'comm', 4: 'pcu', 5: 'twh' },          // Tue is MDT, not a site
      GB:   { 2: 'pcu', 5: 'pcu' },
      AL:   { 1: 'twh', 2: 'support', 3: 'support', 5: 'comm' },
      RW:   { 1: 'comm', 2: 'clinic' },
      MK:   { 2: 'comm', 3: 'twh' },
      HY:   { 3: 'clinic', 4: 'comm', 5: 'shh' },
      SR:   { 1: 'sthHosp', 2: 'sthHosp', 3: 'sthComm', 4: 'sthComm', 5: 'sthHosp' },
      Fadz: { 1: 'sthComm', 3: 'sthComm', 4: 'sthHosp', 5: 'sthComm' }
    },
    cover: {
      pcu: { 3: 'Registrar' },
      twh: { 2: 'CNS + Registrar', 4: 'CNS + Registrar' },
      shh: { 2: 'CNS' }
    }
  },
  {
    id: 'y2027',
    label: '2027 weekly model (provisional)',
    // Switched on from Mon 1 Feb 2027 per Ben, 17 Dec 2026: Luke's start is tentative for
    // the first week of February. Luke only appears from his startDate in data.json, so if
    // his start slips, move that date and he drops out of the cells until then.
    from: '2027-02-01',
    // Source: roster_2027_proposed_draft.html, draft of 27 Nov 2026.
    people: {
      BT:   { 1: 'pcu', 3: 'comm', 4: 'pcu', 5: 'twh' },
      GB:   { 2: 'pcu', 5: 'pcu' },
      AL:   { 1: 'twh', 2: 'support', 3: 'support', 5: 'comm' },
      RW:   { 1: 'comm', 2: 'clinic' },
      MK:   { 2: 'comm', 3: 'twh' },
      HY:   { 3: 'clinic', 4: 'shh' },
      LS:   { 1: 'clinic', 2: 'sthComm', 4: 'comm', 5: 'sthHosp' },  // Wed non-clinical
      SR:   { 1: 'sthHosp', 2: 'sthHosp', 3: 'sthComm', 4: 'sthComm', 5: 'sthHosp' },
      Fadz: { 1: 'sthComm', 3: 'sthComm', 4: 'sthHosp', 5: 'sthComm' }
    },
    cover: {
      pcu: { 3: 'Registrar' },
      twh: { 2: 'CNS + Registrar', 4: 'CNS + Registrar' },
      shh: { 2: 'CNS' }
    }
  }
];

// Shoalhaven: which row each consultant is in on each weekday. Used to place the
// names the holiday plan lists under a single "Shoalhaven" line.
export const SOUTH_PATTERN = {
  Steph: { 1: 'sthHosp', 2: 'sthHosp', 3: 'sthComm', 4: 'sthComm', 5: 'sthHosp' },
  Fadz:  { 1: 'sthComm', 3: 'sthComm', 4: 'sthHosp', 5: 'sthComm' }
};

// Steph works alternate Fridays. 23 Jan 2026 was an OFF Friday (same rule as today.html).
export const STEPH_OFF_FRIDAY_REF = '2026-01-23';

// Clinic (Nowra): Friday mornings at Nowra Community Health Centre, since 11 Sep 2026.
// Steph when she is in, otherwise Fadz. Per Ben, 17 Dec 2026, and the SCH109 extract.
export const NOWRA_CLINIC = { dow: 5, note: 'morning', order: ['SR', 'Fadz'] };

// Registrars. BPTs rotate each term (3 months); ATs every two terms (6 months).
// Term dates: NSW Health four-term clinical year. Allocations per Angela's matrix of
// 16 Dec 2026, the Term 1 BPT allocation email of 15 Dec 2026, and Ben on 17 Dec 2026.
// No leave data is held for registrars.
export const REGISTRARS = [
  { name: 'Charlie McLean',    grade: 'BPT', row: 'pcu',     from: '2026-11-02', to: '2027-01-31' },
  { name: 'Michelle Petersen', grade: 'AT',  row: 'sthHosp', from: '2026-02-02', to: '2027-01-31' },
  { name: 'Emily Murray',      grade: 'AT',  row: 'twh',     from: '2027-02-01', to: '2027-08-01' },
  { name: 'Mian Yang',         grade: 'BPT', row: 'twh',     from: '2027-02-01', to: '2027-05-02' },
  { name: 'Michelle Petersen', grade: 'AT',  row: 'pcu',     from: '2027-02-01', to: '2027-08-01' },
  { name: 'Dominic Sellers',   grade: 'AT',  row: 'twh',     from: '2027-08-02', to: '2028-02-06' },
  { name: 'Patrick Loui',      grade: 'AT',  row: 'pcu',     from: '2027-08-02', to: '2028-02-06' },
  { name: 'Emily Murray',      grade: 'AT',  row: 'comm',    from: '2027-08-02', to: '2028-02-06' },
  { name: 'Michelle Petersen', grade: 'AT',  row: 'sthComm', from: '2027-08-02', to: '2028-02-06' }
];

// Holiday period cover, Monday 14 December 2026 to Friday 29 January 2027.
// Converted by script from holiday_cover_2026-27.html (issued 8 Dec 2026), one entry
// per weekday. 'sth' is the plan's single Shoalhaven line; SOUTH_PATTERN splits it.
// 'chg' marks cells that differ from the November model. 'ph' marks a public holiday.
export const HOLIDAY_LABEL = 'Holiday period cover';
export const HOLIDAY = {
 "2026-12-14": {
  "leave": {
   "t": "leave",
   "names": []
  },
  "pcu": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "t": "name",
   "names": [
    "Angela"
   ]
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2026-12-15": {
  "leave": {
   "t": "leave",
   "names": []
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Muoi"
   ]
  },
  "clinic": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "twh": {
   "t": "none"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2026-12-16": {
  "leave": {
   "t": "leave",
   "names": []
  },
  "pcu": {
   "t": "none"
  },
  "comm": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "clinic": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "twh": {
   "t": "name",
   "names": [
    "Muoi"
   ]
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2026-12-17": {
  "leave": {
   "t": "leave",
   "names": [
    "Steph"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "t": "none"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Fadz"
   ]
  }
 },
 "2026-12-18": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela",
    "Steph"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "sth": {
   "t": "name",
   "names": [
    "Fadz"
   ]
  }
 },
 "2026-12-21": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela"
   ]
  },
  "pcu": {
   "chg": true,
   "t": "none"
  },
  "comm": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "chg": true,
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2026-12-22": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Muoi"
   ]
  },
  "clinic": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "twh": {
   "t": "none"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2026-12-23": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela"
   ]
  },
  "pcu": {
   "t": "none"
  },
  "comm": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "clinic": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "twh": {
   "t": "name",
   "names": [
    "Muoi"
   ]
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2026-12-24": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "t": "none"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2026-12-25": {
  "ph": "Christmas Day"
 },
 "2026-12-28": {
  "ph": "Public holiday"
 },
 "2026-12-29": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela",
    "Ron"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Muoi"
   ]
  },
  "clinic": {
   "chg": true,
   "t": "closed",
   "label": "Closed"
  },
  "twh": {
   "t": "none"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2026-12-30": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela"
   ]
  },
  "pcu": {
   "t": "none"
  },
  "comm": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "clinic": {
   "chg": true,
   "t": "closed",
   "label": "Closed"
  },
  "twh": {
   "t": "name",
   "names": [
    "Muoi"
   ]
  },
  "shh": {
   "chg": true,
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2026-12-31": {
  "ph": "Public holiday"
 },
 "2027-01-01": {
  "ph": "New Year's Day"
 },
 "2027-01-04": {
  "leave": {
   "t": "leave",
   "names": []
  },
  "pcu": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "t": "name",
   "names": [
    "Angela"
   ]
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2027-01-05": {
  "leave": {
   "t": "leave",
   "names": [
    "Muoi"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "clinic": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-06": {
  "leave": {
   "t": "leave",
   "names": [
    "Muoi"
   ]
  },
  "pcu": {
   "t": "none"
  },
  "comm": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "clinic": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2027-01-07": {
  "leave": {
   "t": "leave",
   "names": [
    "Fadz"
   ]
  },
  "pcu": {
   "chg": true,
   "t": "none"
  },
  "comm": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "chg": true,
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-08": {
  "leave": {
   "t": "leave",
   "names": [
    "Fadz"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Angela"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "shh": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "sth": {
   "t": "none",
   "note": "Steph's Friday off, Fadz on leave",
   "chg": true
  }
 },
 "2027-01-11": {
  "leave": {
   "t": "leave",
   "names": [
    "Fadz"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "t": "name",
   "names": [
    "Angela"
   ]
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "chg": true,
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-12": {
  "leave": {
   "t": "leave",
   "names": [
    "Muoi"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "clinic": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-13": {
  "leave": {
   "t": "leave",
   "names": [
    "Muoi",
    "Fadz"
   ]
  },
  "pcu": {
   "t": "none"
  },
  "comm": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "clinic": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "chg": true,
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-14": {
  "leave": {
   "t": "leave",
   "names": [
    "Fadz"
   ]
  },
  "pcu": {
   "chg": true,
   "t": "none"
  },
  "comm": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "chg": true,
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-15": {
  "leave": {
   "t": "leave",
   "names": [
    "Fadz"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Angela"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "shh": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "sth": {
   "chg": true,
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-18": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela",
    "Fadz"
   ]
  },
  "pcu": {
   "chg": true,
   "t": "none"
  },
  "comm": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "chg": true,
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "chg": true,
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-19": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela",
    "Muoi"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "clinic": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-20": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela",
    "Muoi",
    "Fadz"
   ]
  },
  "pcu": {
   "t": "none"
  },
  "comm": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "clinic": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "chg": true,
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-21": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela",
    "Fadz"
   ]
  },
  "pcu": {
   "chg": true,
   "t": "none"
  },
  "comm": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "chg": true,
   "t": "name",
   "names": [
    "Steph"
   ]
  }
 },
 "2027-01-22": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela",
    "Fadz"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "sth": {
   "t": "none",
   "note": "Steph's Friday off, Fadz on leave",
   "chg": true
  }
 },
 "2027-01-25": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Ron"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "chg": true,
   "t": "none"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2027-01-26": {
  "ph": "Australia Day"
 },
 "2027-01-27": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela"
   ]
  },
  "pcu": {
   "t": "none"
  },
  "comm": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "clinic": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "twh": {
   "t": "name",
   "names": [
    "Muoi"
   ]
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2027-01-28": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Ben"
   ]
  },
  "comm": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "t": "none"
  },
  "shh": {
   "t": "none"
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 },
 "2027-01-29": {
  "leave": {
   "t": "leave",
   "names": [
    "Angela"
   ]
  },
  "pcu": {
   "t": "name",
   "names": [
    "Greg"
   ]
  },
  "comm": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "clinic": {
   "t": "none"
  },
  "twh": {
   "chg": true,
   "t": "tele",
   "label": "Ben telesupport"
  },
  "shh": {
   "t": "name",
   "names": [
    "Helen"
   ]
  },
  "sth": {
   "t": "name",
   "names": [
    "Steph",
    "Fadz"
   ]
  }
 }
};
