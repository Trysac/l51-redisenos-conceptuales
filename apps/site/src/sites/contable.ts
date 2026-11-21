/** Case 1 "after": Contadores Valdivia & Asociados (fictitious). Bilingual content and data. */
export const contable = {
  name: 'Contadores Valdivia & Asociados',
  base: '/demos/contable/despues',
  whatsappDemo: true,
  email: 'consultas@valdivia-contadores.example',
  address: 'Av. de Demostración 456, San Isidro, Lima (dirección ficticia)',
  hours: { es: 'Lunes a viernes, 9:00 a 18:00', en: 'Monday to Friday, 9:00 to 18:00' },
  nav: {
    es: [
      ['', 'Inicio'],
      ['servicios/', 'Servicios'],
      ['nosotros/', 'Nosotros'],
      ['preguntas/', 'Preguntas'],
      ['contacto/', 'Contacto'],
    ],
    en: [
      ['', 'Home'],
      ['servicios/', 'Services'],
      ['nosotros/', 'About us'],
      ['preguntas/', 'FAQ'],
      ['contacto/', 'Contact'],
    ],
  },
  hero: {
    es: {
      title: 'Tu contabilidad al día, sin sorpresas con SUNAT',
      lead: 'Llevamos la contabilidad, las declaraciones y las planillas de pymes en Lima desde hace 20 años. Te respondemos el mismo día.',
      cta: 'Escríbenos por WhatsApp',
    },
    en: {
      title: 'Your books up to date, with no surprises from SUNAT',
      lead: 'We have kept the books, tax returns and payroll of small businesses in Lima for 20 years. We reply the same day.',
      cta: 'Message us on WhatsApp',
    },
  },
  trust: {
    es: ['Contadores colegiados', 'Más de 150 empresas atendidas', 'Respuesta el mismo día hábil'],
    en: [
      'Certified public accountants',
      'More than 150 companies served',
      'Same-business-day replies',
    ],
  },
  services: [
    {
      id: 'contabilidad',
      price: 'S/ 350',
      es: [
        'Contabilidad mensual',
        'Registro de compras y ventas, libros electrónicos (PLE) y estados financieros.',
      ],
      en: [
        'Monthly bookkeeping',
        'Purchase and sales records, electronic books (PLE) and financial statements.',
      ],
    },
    {
      id: 'declaraciones',
      price: 'S/ 120',
      es: [
        'Declaraciones mensuales',
        'PDT 621 (IGV y renta), con el cronograma de vencimientos de tu RUC.',
      ],
      en: [
        'Monthly tax returns',
        'Form 621 (IGV and income tax), following the due dates of your RUC.',
      ],
    },
    {
      id: 'planillas',
      price: 'S/ 25 por trabajador',
      es: ['Planillas y PLAME', 'Boletas de pago, CTS, gratificaciones, EsSalud y AFP.'],
      en: ['Payroll', 'Payslips, severance (CTS), bonuses, health insurance and pensions.'],
    },
    {
      id: 'anual',
      price: 'S/ 450',
      es: ['Declaración anual', 'Renta anual de tercera categoría y de personas naturales.'],
      en: ['Annual return', 'Annual corporate and personal income tax returns.'],
    },
    {
      id: 'constitucion',
      price: 'S/ 900',
      es: [
        'Constitución de empresas',
        'SAC, EIRL o SRL: minuta, escritura, RUC y régimen tributario.',
      ],
      en: ['Company formation', 'SAC, EIRL or SRL: deed, notary, RUC and tax regime.'],
    },
    {
      id: 'asesoria',
      price: 'S/ 180 por hora',
      es: ['Asesoría tributaria', 'Fiscalizaciones, fraccionamientos y planeamiento.'],
      en: ['Tax advice', 'Audits, payment plans and planning.'],
    },
  ],
  team: [
    {
      es: ['CPC Ernesto Valdivia', 'Socio fundador'],
      en: ['Ernesto Valdivia, CPA', 'Founding partner'],
    },
    { es: ['CPC Lucía Ramos', 'Tributación'], en: ['Lucía Ramos, CPA', 'Tax'] },
    { es: ['Bach. Diego Huamán', 'Planillas'], en: ['Diego Huamán', 'Payroll'] },
  ],
  faq: [
    {
      es: [
        '¿Cuánto cuesta llevar mi contabilidad?',
        'Depende del régimen y del volumen de comprobantes. La contabilidad mensual para una pyme del RMT empieza en S/ 350; te enviamos una propuesta cerrada.',
      ],
      en: [
        'How much does bookkeeping cost?',
        'It depends on your tax regime and the number of invoices. Monthly bookkeeping for a small company starts at S/ 350; we send a fixed proposal.',
      ],
    },
    {
      es: [
        '¿Pueden atender empresas fuera de Lima?',
        'Sí. Trabajamos con comprobantes electrónicos y reuniones por videollamada.',
      ],
      en: [
        'Do you work with companies outside Lima?',
        'Yes. We work with electronic invoices and video calls.',
      ],
    },
    {
      es: [
        '¿Qué necesito para empezar?',
        'Tu RUC, la clave SOL o una clave secundaria, y los comprobantes del último mes.',
      ],
      en: [
        'What do I need to start?',
        'Your RUC, your SUNAT access (or a secondary user) and last month’s invoices.',
      ],
    },
    {
      es: ['¿Atienden a extranjeros con empresa en Perú?', 'Sí, en español o en inglés.'],
      en: ['Do you serve foreigners with a company in Peru?', 'Yes, in Spanish or English.'],
    },
  ],
} as const;
