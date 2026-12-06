import { PUNE_AREAS } from '../geo';
import { computeTrustScore } from '../trust';
import type {
  AppEvent,
  Job,
  JobPrivate,
  PortfolioItem,
  Verification,
  Worker,
  WorkerContact,
} from './types';

function areaCoords(name: string) {
  const a = PUNE_AREAS.find((item) => item.name === name) ?? PUNE_AREAS[0];
  return { lat: a.lat, lng: a.lng };
}

export interface SeedBundle {
  workers: Worker[];
  workerContacts: WorkerContact[];
  portfolio: PortfolioItem[];
  verifications: Verification[];
  jobs: Job[];
  jobPrivate: JobPrivate[];
  events: AppEvent[];
}

export function buildSeedBundle(): SeedBundle {
  const now = Date.now();
  const iso = (daysAgo: number) => new Date(now - daysAgo * 86_400_000).toISOString();

  const rawWorkers = [
    {
      id: '11111111-1111-4111-8111-111111110101',
      worker_code: 'WL-PN-0101',
      user_id: 'aaaa1111-1111-4111-8111-111111110101',
      name: 'रमेश शिंदे (Ramesh Shinde)',
      trade: 'plumber',
      skills: ['pipe fitting', 'tap repair', 'bathroom leakage', 'water tank', 'cpvc'],
      years_experience: 11,
      area: 'Kothrud',
      availability: 'available',
      preferred_work: 'both',
      language: 'hi',
      bio_local: 'मैं कोथरूड, पुणे में 11 साल से प्लंबिंग और बाथरूम लीकेज मरम्मत का काम करता हूँ। साफ़ काम और समय पर सेवा मेरी पहचान है।',
      bio_en: 'I have 11 years of plumbing experience in Kothrud, Pune, specializing in CPVC pipe fitting, bathroom leakage repair, and water tank setup.',
      phone: '9822010101',
      show_phone: true,
      phone_verified: true,
      photo_url: 'https://picsum.photos/seed/ramesh-plumber/400/400',
      portCount: 5,
      verifications: [
        { job_title: 'Kitchen sink mixer & CPVC replacement', customer_name: 'Sneha', rating: 5, comment: 'Arrived on time and fixed leakage neatly.' },
        { job_title: 'Overhead water tank float valve install', customer_name: 'Amit', rating: 5, comment: 'Very clean plumbing joints.' },
        { job_title: 'Bathroom concealed valve repair', customer_name: 'Priya', rating: 4, comment: 'Good work and fair pricing.' },
        { job_title: 'Balcony drain pipe unclogging', customer_name: 'Rohan', rating: 5, comment: 'Solved a recurring blockage quickly.' },
      ],
    },
    {
      id: '11111111-1111-4111-8111-111111110102',
      worker_code: 'WL-PN-0102',
      user_id: 'aaaa1111-1111-4111-8111-111111110102',
      name: 'संजय जाधव (Sanjay Jadhav)',
      trade: 'plumber',
      skills: ['solar water heater', 'pipe fitting', 'drainage', 'pump repair'],
      years_experience: 8,
      area: 'Wakad',
      availability: 'available',
      preferred_work: 'contract',
      language: 'mr',
      bio_local: 'मी वाकडमध्ये ८ वर्षांपासून प्लंबिंग आणि सोलर वॉटर हीटर फिटिंगचे काम करतो.',
      bio_en: '8 years of plumbing and solar water heater fitting experience across Wakad and nearby societies.',
      phone: '9822010102',
      show_phone: true,
      phone_verified: true,
      photo_url: 'https://picsum.photos/seed/sanjay-plumber/400/400',
      portCount: 4,
      verifications: [
        { job_title: 'Solar heater inlet pipe fitting', customer_name: 'Neha', rating: 5, comment: 'Zero leaks after pressure test.' },
        { job_title: 'Pressure pump installation', customer_name: 'Vikram', rating: 4, comment: 'Neat wiring and piping.' },
        { job_title: 'Washroom tap & flush replacement', customer_name: 'Meera', rating: 5, comment: 'Polite and thorough.' },
      ],
    },
    {
      id: '11111111-1111-4111-8111-111111110103',
      worker_code: 'WL-PN-0103',
      user_id: 'aaaa1111-1111-4111-8111-111111110103',
      name: 'Imran Shaikh',
      trade: 'plumber',
      skills: ['bathroom renovation', 'upvc', 'motor fitting', 'leakage'],
      years_experience: 6,
      area: 'Hadapsar',
      availability: 'weekends',
      preferred_work: 'daily wage',
      language: 'en',
      bio_local: 'Skilled plumber in Hadapsar for UPVC lines, motor pumps, and bathroom fittings.',
      bio_en: 'Skilled plumber in Hadapsar with 6 years of experience in UPVC lines, motor pumps, and bathroom fittings.',
      phone: '9822010103',
      show_phone: true,
      phone_verified: false,
      photo_url: 'https://picsum.photos/seed/imran-plumber/400/400',
      portCount: 3,
      verifications: [
        { job_title: 'Borewell motor starter & pipe fix', customer_name: 'Suresh', rating: 4, comment: 'Quick fix at short notice.' },
        { job_title: 'Kitchen drain trap replacement', customer_name: 'Anjali', rating: 5, comment: 'Clean job.' },
      ],
    },
    {
      id: '11111111-1111-4111-8111-111111110104',
      worker_code: 'WL-PN-0104',
      user_id: 'aaaa1111-1111-4111-8111-111111110104',
      name: 'प्रकाश कुलकर्णी (Prakash Pawar)',
      trade: 'electrician',
      skills: ['house wiring', 'mcb panel', 'inverter', 'fan installation', 'earthing'],
      years_experience: 14,
      area: 'Baner',
      availability: 'available',
      preferred_work: 'both',
      language: 'mr',
      bio_local: 'मी बाणेरमध्ये १४ वर्षांपासून घरगुती वायरिंग, इन्व्हर्टर आणि MCB पॅनेलचे सुरक्षित काम करतो.',
      bio_en: '14 years experienced electrician in Baner handling concealed wiring, MCB distribution boards, inverters, and earthing.',
      phone: '9822010104',
      show_phone: true,
      phone_verified: true,
      photo_url: 'https://picsum.photos/seed/prakash-electrician/400/400',
      portCount: 5,
      verifications: [
        { job_title: '3BHK MCB board upgrade & earthing', customer_name: 'Kiran', rating: 5, comment: 'Safety-first and labeled every breaker.' },
        { job_title: 'Inverter backup wiring for 4 rooms', customer_name: 'Deepak', rating: 5, comment: 'Clean concealed work.' },
        { job_title: 'Ceiling fans & chandelier install', customer_name: 'Pooja', rating: 5, comment: 'Very reliable.' },
        { job_title: 'AC 20A power point wiring', customer_name: 'Manish', rating: 4, comment: 'Completed in two hours.' },
      ],
    },
    {
      id: '11111111-1111-4111-8111-111111110105',
      worker_code: 'WL-PN-0105',
      user_id: 'aaaa1111-1111-4111-8111-111111110105',
      name: 'अजय वर्मा (Ajay Verma)',
      trade: 'electrician',
      skills: ['led lighting', 'switchboard', 'fault finding', 'cctv wiring'],
      years_experience: 7,
      area: 'Viman Nagar',
      availability: 'available',
      preferred_work: 'daily wage',
      language: 'hi',
      bio_local: 'विमान नगर में 7 साल का अनुभव। स्विचबोर्ड, एलईडी लाइटिंग और शॉर्ट-सर्किट फॉल्ट ठीक करता हूँ।',
      bio_en: '7 years experience in Viman Nagar for switchboards, LED profile lighting, CCTV cabling, and fault diagnosis.',
      phone: '9822010105',
      show_phone: true,
      phone_verified: true,
      photo_url: 'https://picsum.photos/seed/ajay-electrician/400/400',
      portCount: 4,
      verifications: [
        { job_title: 'Shop LED profile light setup', customer_name: 'Nikhil', rating: 5, comment: 'Bright, neat wiring.' },
        { job_title: 'Short circuit troubleshooting', customer_name: 'Kavita', rating: 4, comment: 'Found the fault fast.' },
      ],
    },
    {
      id: '11111111-1111-4111-8111-111111110106',
      worker_code: 'WL-PN-0106',
      user_id: 'aaaa1111-1111-4111-8111-111111110106',
      name: 'महादेव गायकवाड (Mahadev Gaikwad)',
      trade: 'mason',
      skills: ['tile work', 'plastering', 'brickwork', 'waterproofing', 'granite'],
      years_experience: 16,
      area: 'Katraj',
      availability: 'available',
      preferred_work: 'contract',
      language: 'mr',
      bio_local: 'मी कात्रज परिसरात १६ वर्षांपासून टाइल्स, प्लास्टर, वॉटरप्रूफिंग आणि बांधकामाचे काम करतो.',
      bio_en: '16 years of masonry experience in Katraj covering vitrified tile laying, plastering, waterproofing, and granite counters.',
      phone: '9822010106',
      show_phone: true,
      phone_verified: true,
      photo_url: 'https://picsum.photos/seed/mahadev-mason/400/400',
      portCount: 6,
      verifications: [
        { job_title: 'Terrace chemical waterproofing', customer_name: 'Rajesh', rating: 5, comment: 'No dampness after monsoon.' },
        { job_title: 'Kitchen granite platform & wall tiles', customer_name: 'Sunita', rating: 5, comment: 'Perfect level and grouting.' },
        { job_title: 'Bathroom anti-skid tile redo', customer_name: 'Prasad', rating: 5, comment: 'Excellent slope toward drain.' },
      ],
    },
    {
      id: '11111111-1111-4111-8111-111111110107',
      worker_code: 'WL-PN-0107',
      user_id: 'aaaa1111-1111-4111-8111-111111110107',
      name: 'राजू यादव (Raju Yadav)',
      trade: 'mason',
      skills: ['brickwork', 'plaster', 'compound wall', 'flooring'],
      years_experience: 10,
      area: 'Pimpri',
      availability: 'busy',
      preferred_work: 'contract',
      language: 'hi',
      bio_local: 'पिंपरी में 10 साल से ईंट चुनाई, प्लास्टर और फ़्लोरिंग का काम कर रहा हूँ।',
      bio_en: '10 years of masonry experience in Pimpri for brickwork, exterior plastering, compound walls, and flooring.',
      phone: '9822010107',
      show_phone: false,
      phone_verified: false,
      photo_url: 'https://picsum.photos/seed/raju-mason/400/400',
      portCount: 3,
      verifications: [],
    },
    {
      id: '11111111-1111-4111-8111-111111110108',
      worker_code: 'WL-PN-0108',
      user_id: 'aaaa1111-1111-4111-8111-111111110108',
      name: 'विश्वकर्मा सुतार (Vishwakarma Sutar)',
      trade: 'carpenter',
      skills: ['modular kitchen', 'wardrobe', 'door lock', 'hinges', 'laminate'],
      years_experience: 12,
      area: 'Aundh',
      availability: 'available',
      preferred_work: 'both',
      language: 'hi',
      bio_local: 'औंध में 12 साल से मॉड्यूलर किचन, अलमारी, दरवाज़े और लैमिनेट का बढ़ई काम करता हूँ।',
      bio_en: '12 years experienced carpenter in Aundh crafting modular kitchens, wardrobes, door frames, and hardware fittings.',
      phone: '9822010108',
      show_phone: true,
      phone_verified: true,
      photo_url: 'https://picsum.photos/seed/vishwa-carpenter/400/400',
      portCount: 5,
      verifications: [
        { job_title: 'Sliding wardrobe & soft-close hinges', customer_name: 'Tanvi', rating: 5, comment: 'Smooth channels and sharp laminate edges.' },
        { job_title: 'Main teak door mortise lock fix', customer_name: 'Arjun', rating: 5, comment: 'Precision chisel work.' },
      ],
    },
    {
      id: '11111111-1111-4111-8111-111111110109',
      worker_code: 'WL-PN-0109',
      user_id: 'aaaa1111-1111-4111-8111-111111110109',
      name: 'Sagar Kadam',
      trade: 'carpenter',
      skills: ['bed making', 'tv unit', 'wooden repair', 'plywood'],
      years_experience: 5,
      area: 'Hinjewadi',
      availability: 'available',
      preferred_work: 'daily wage',
      language: 'en',
      bio_local: 'Carpenter in Hinjewadi for custom TV units, storage beds, and quick furniture repairs.',
      bio_en: 'Carpenter in Hinjewadi with 5 years experience in custom TV units, storage beds, and furniture repair.',
      phone: '9822010109',
      show_phone: true,
      phone_verified: false,
      photo_url: 'https://picsum.photos/seed/sagar-carpenter/400/400',
      portCount: 3,
      verifications: [],
    },
    {
      id: '11111111-1111-4111-8111-111111110110',
      worker_code: 'WL-PN-0110',
      user_id: 'aaaa1111-1111-4111-8111-111111110110',
      name: 'दिलीप मोरे (Dilip More)',
      trade: 'painter',
      skills: ['interior paint', 'putty', 'texture wall', 'waterproof coat', 'wood polish'],
      years_experience: 9,
      area: 'Shivajinagar',
      availability: 'available',
      preferred_work: 'contract',
      language: 'mr',
      bio_local: 'शिवाजीनगरमध्ये ९ वर्षांपासून इंटिरिअर पेंटिंग, पुट्टी, टेक्सचर आणि वुड पॉलिशचे काम करतो.',
      bio_en: '9 years of house painting experience in Shivajinagar including wall putty, royal emulsion, textures, and wood polish.',
      phone: '9822010110',
      show_phone: true,
      phone_verified: true,
      photo_url: 'https://picsum.photos/seed/dilip-painter/400/400',
      portCount: 4,
      verifications: [
        { job_title: '2BHK full putty & emulsion paint', customer_name: 'Nandini', rating: 5, comment: 'Covered furniture properly and zero drips.' },
        { job_title: 'Living room accent texture wall', customer_name: 'Rohan', rating: 4, comment: 'Great color finish.' },
      ],
    },
    {
      id: '11111111-1111-4111-8111-111111110111',
      worker_code: 'WL-PN-0111',
      user_id: 'aaaa1111-1111-4111-8111-111111110111',
      name: 'असलम पठाण (Aslam Pathan)',
      trade: 'welder',
      skills: ['safety grill', 'ms gate', 'shed fabrication', 'stair railing'],
      years_experience: 13,
      area: 'Chinchwad',
      availability: 'available',
      preferred_work: 'contract',
      language: 'hi',
      bio_local: 'चिंचवड में 13 साल से विंडो ग्रिल, मेन गेट, शेड और लोहे की रेलिंग की वेल्डिंग करता हूँ।',
      bio_en: '13 years of MS fabrication and welding experience in Chinchwad for window safety grills, gates, railings, and terrace sheds.',
      phone: '9822010111',
      show_phone: true,
      phone_verified: false,
      photo_url: 'https://picsum.photos/seed/aslam-welder/400/400',
      portCount: 4,
      verifications: [],
    },
    {
      id: '11111111-1111-4111-8111-111111110112',
      worker_code: 'WL-PN-0112',
      user_id: 'aaaa1111-1111-4111-8111-111111110112',
      name: 'गणेश सुतार (Ganesh Panchal)',
      trade: 'furniture',
      skills: ['sofa frame', 'dining table', 'office workstation', 'teak finish'],
      years_experience: 10,
      area: 'Kharadi',
      availability: 'weekends',
      preferred_work: 'contract',
      language: 'mr',
      bio_local: 'खराडीमध्ये १० वर्षांपासून कस्टम सोफा फ्रेम, डायनिंग टेबल आणि ऑफिस फर्निचर तयार करतो.',
      bio_en: '10 years crafting custom solid wood dining tables, sofa frames, and office workstations in Kharadi.',
      phone: '9822010112',
      show_phone: true,
      phone_verified: false,
      photo_url: 'https://picsum.photos/seed/ganesh-furniture/400/400',
      portCount: 3,
      verifications: [],
    },
  ];

  const portfolio: PortfolioItem[] = [];
  const verifications: Verification[] = [];
  const workers: Worker[] = [];
  const workerContacts: WorkerContact[] = [];
  const events: AppEvent[] = [];

  rawWorkers.forEach((rw, wIdx) => {
    const coords = areaCoords(rw.area);
    for (let i = 1; i <= rw.portCount; i += 1) {
      portfolio.push({
        id: `22222222-2222-4222-8222-${String(wIdx + 1).padStart(4, '0')}${String(i).padStart(8, '0')}`,
        worker_id: rw.id,
        title: `${rw.skills[0] ?? rw.trade} project #${i}`,
        category: rw.trade,
        skill_tags: rw.skills.slice(0, 3),
        description: `Completed ${rw.skills[0] ?? rw.trade} work in ${rw.area}, Pune with clean finishing and durable materials.`,
        quality_note: 'Consistent alignment and clean finish.',
        before_url: i === 1 ? `https://picsum.photos/seed/${rw.worker_code}-before-${i}/1200/800` : null,
        after_url: `https://picsum.photos/seed/${rw.worker_code}-work-${i}/1200/800`,
        created_at: iso(20 - i),
      });
    }

    rw.verifications.forEach((v, vIdx) => {
      const token = `seedver${String(wIdx + 1).padStart(2, '0')}${String(vIdx + 1).padStart(2, '0')}aabbccdd`;
      verifications.push({
        token,
        worker_id: rw.id,
        job_title: v.job_title,
        customer_name: v.customer_name,
        status: 'confirmed',
        rating: v.rating,
        comment: v.comment,
        created_at: iso(15 - vIdx),
        confirmed_at: iso(14 - vIdx),
      });
      events.push({
        id: `44444444-4444-4444-8444-${String(wIdx + 1).padStart(4, '0')}${String(vIdx + 1).padStart(8, '0')}`,
        type: 'verification_confirmed',
        worker_id: rw.id,
        duration_ms: null,
        meta: { rating: v.rating },
        created_at: iso(14 - vIdx),
      });
    });

    const avgRating =
      rw.verifications.length > 0
        ? rw.verifications.reduce((sum, v) => sum + v.rating, 0) / rw.verifications.length
        : 0;

    const trust = computeTrustScore({
      verifiedJobsCount: rw.verifications.length,
      avgRating,
      portfolioCount: rw.portCount,
      name: rw.name,
      trade: rw.trade,
      skills: rw.skills,
      area: rw.area,
      bioEn: rw.bio_en,
    });

    workers.push({
      id: rw.id,
      worker_code: rw.worker_code,
      user_id: rw.user_id,
      name: rw.name,
      trade: rw.trade,
      skills: rw.skills,
      years_experience: rw.years_experience,
      area: rw.area,
      city: 'Pune',
      lat: coords.lat,
      lng: coords.lng,
      availability: rw.availability,
      preferred_work: rw.preferred_work,
      language: rw.language,
      bio_local: rw.bio_local,
      bio_en: rw.bio_en,
      show_phone: rw.show_phone,
      photo_url: rw.photo_url,
      phone_verified: rw.phone_verified,
      verified_jobs: trust.verifiedJobs,
      avg_rating: trust.avgRating,
      trust_score: trust.trustScore,
      created_at: iso(30 - wIdx),
    });

    workerContacts.push({
      worker_id: rw.id,
      phone: rw.phone,
      updated_at: iso(30 - wIdx),
    });

    events.push({
      id: `55555555-5555-4555-8555-${String(wIdx + 1).padStart(12, '0')}`,
      type: 'onboarding_completed',
      worker_id: rw.id,
      duration_ms: (65 + ((wIdx * 7) % 45)) * 1000,
      meta: { language: rw.language },
      created_at: iso(30 - wIdx),
    });
  });

  // Add extra onboarding & match events so 40+ events exist
  for (let i = 0; i < 18; i += 1) {
    events.push({
      id: `66666666-6666-4666-8666-${String(i + 1).padStart(12, '0')}`,
      type: i % 2 === 0 ? 'match_run' : 'onboarding_completed',
      worker_id: workers[i % workers.length].id,
      duration_ms: i % 2 === 0 ? 1800 : (70 + (i % 38)) * 1000,
      meta: null,
      created_at: iso(10 - (i % 9)),
    });
  }

  const rawJobs = [
    {
      id: '33333333-3333-4333-8333-333333330001',
      title: 'Bathroom mixer tap & sink leakage repair',
      description: 'Need an experienced plumber in Kothrud to replace a leaking kitchen mixer tap and seal bathroom CPVC joint.',
      trade: 'plumber',
      location_text: 'Kothrud',
      ...areaCoords('Kothrud'),
      budget: 1500,
      duration: '1 day',
      posted_by_name: 'Sneha Kulkarni',
      posted_by_phone: '9822099001',
      manage_key: 'seedmanagekey0001',
      status: 'open',
      created_at: iso(4),
    },
    {
      id: '33333333-3333-4333-8333-333333330002',
      title: 'Inverter wiring & 2 ceiling fans install',
      description: 'Looking for a licensed electrician in Baner to wire inverter backup to 3 bedrooms and mount two fans.',
      trade: 'electrician',
      location_text: 'Baner',
      ...areaCoords('Baner'),
      budget: 2400,
      duration: '1 day',
      posted_by_name: 'Rohan Joshi',
      posted_by_phone: '9822099002',
      manage_key: 'seedmanagekey0002',
      status: 'open',
      created_at: iso(3),
    },
    {
      id: '33333333-3333-4333-8333-333333330003',
      title: 'Balcony waterproofing & anti-skid tiles',
      description: 'Need a mason in Katraj for 80 sq ft balcony waterproofing coat and anti-skid tile laying.',
      trade: 'mason',
      location_text: 'Katraj',
      ...areaCoords('Katraj'),
      budget: 8500,
      duration: '3 days',
      posted_by_name: 'Amol Deshmukh',
      posted_by_phone: '9822099003',
      manage_key: 'seedmanagekey0003',
      status: 'open',
      created_at: iso(2),
    },
    {
      id: '33333333-3333-4333-8333-333333330004',
      title: 'Modular kitchen hinge & drawer channel repair',
      description: 'Carpenter needed in Aundh to replace 6 soft-close hinges and align two kitchen tandem drawers.',
      trade: 'carpenter',
      location_text: 'Aundh',
      ...areaCoords('Aundh'),
      budget: 1800,
      duration: 'Half day',
      posted_by_name: 'Meera Gokhale',
      posted_by_phone: '9822099004',
      manage_key: 'seedmanagekey0004',
      status: 'open',
      created_at: iso(2),
    },
    {
      id: '33333333-3333-4333-8333-333333330005',
      title: '2BHK living room putty and interior repaint',
      description: 'Painter required in Shivajinagar for wall putty touch-up and two coats of washable emulsion.',
      trade: 'painter',
      location_text: 'Shivajinagar',
      ...areaCoords('Shivajinagar'),
      budget: 11000,
      duration: '4 days',
      posted_by_name: 'Vikram Sathe',
      posted_by_phone: '9822099005',
      manage_key: 'seedmanagekey0005',
      status: 'open',
      created_at: iso(1),
    },
  ];

  const jobs: Job[] = rawJobs.map((rj) => ({
    id: rj.id,
    title: rj.title,
    description: rj.description,
    trade: rj.trade,
    location_text: rj.location_text,
    lat: rj.lat,
    lng: rj.lng,
    budget: rj.budget,
    duration: rj.duration,
    posted_by_name: rj.posted_by_name,
    status: rj.status,
    created_at: rj.created_at,
  }));
  const jobPrivate: JobPrivate[] = rawJobs.map((rj) => ({
    job_id: rj.id,
    posted_by_phone: rj.posted_by_phone,
    manage_key: rj.manage_key,
    created_at: rj.created_at,
  }));

  for (const job of jobs) {
    events.push({
      id: `77777777-7777-4777-8777-${job.id.slice(-12)}`,
      type: 'job_posted',
      worker_id: null,
      duration_ms: null,
      meta: { trade: job.trade },
      created_at: job.created_at,
    });
  }

  return { workers, workerContacts, portfolio, verifications, jobs, jobPrivate, events };
}
