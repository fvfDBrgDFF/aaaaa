'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Sidebar from '@/components/Sidebar';

type TopicData = Record<string, Record<string, Record<string, string[]>>>;

const TOPICS: TopicData = {
  OCR: {
    Biology: {
      'Module 2: Foundations in Biology': [
        'Cell structure', 'Biological molecules — carbohydrates', 'Biological molecules — lipids',
        'Biological molecules — proteins', 'Nucleotides and nucleic acids', 'Enzymes',
        'Biological membranes', 'Mitosis and the cell cycle', 'Cell diversity and organisation',
      ],
      'Module 3: Exchange and Transport': [
        'Exchange surfaces', 'Transport in animals — heart', 'Transport in animals — blood vessels',
        'Transport in animals — blood and tissue fluid', 'Transport in plants — xylem and transpiration',
        'Transport in plants — phloem and translocation',
      ],
      'Module 4: Biodiversity, Evolution and Disease': [
        'Communicable diseases', 'The immune system — B lymphocytes', 'The immune system — T lymphocytes',
        'Vaccination and antibodies', 'Biodiversity', 'Classification', 'Evolution — evidence and mechanisms',
      ],
      'Module 5: Communication, Homeostasis and Energy': [
        'Communication and homeostasis', 'Excretion — kidneys and urine', 'Neuronal communication — action potentials',
        'Neuronal communication — synapses', 'Hormonal communication', 'Plant and animal responses',
        'Photosynthesis — light-dependent reaction', 'Photosynthesis — Calvin cycle',
        'Respiration — glycolysis', 'Respiration — Krebs cycle', 'Respiration — oxidative phosphorylation',
      ],
      'Module 6: Genetics, Evolution and Ecosystems': [
        'Genetics — monohybrid inheritance', 'Genetics — dihybrid inheritance', 'Sex linkage and codominance',
        'Manipulating genomes — PCR and electrophoresis', 'Manipulating genomes — genetic engineering',
        'Cloning', 'Biotechnology', 'Ecosystems and energy flow', 'Populations and succession',
        'Biodiversity and conservation', 'Evolution by natural selection',
      ],
    },
    Psychology: {
      'Social Psychology (OCR)': [
        'Conformity types and explanations', 'Obedience — Milgram studies',
        'Situational variables affecting obedience', 'Dispositional explanation — authoritarian personality',
        'Resistance to social influence', 'Minority influence and social change',
      ],
      'Cognitive Psychology — Memory (OCR)': [
        'The multi-store model', 'Types of long-term memory', 'The working memory model',
        'Forgetting — interference theory', 'Forgetting — retrieval failure',
        'Eyewitness testimony — factors affecting accuracy', 'Cognitive interview',
      ],
      'Developmental Psychology — Attachment (OCR)': [
        'Caregiver-infant interactions', 'Stages of attachment — Schaffer',
        'Animal studies of attachment', 'Explanations of attachment — learning theory',
        "Explanations of attachment — Bowlby's monotropic theory",
        'Types of attachment — Strange Situation', 'Cultural variations in attachment',
        "Bowlby's theory of maternal deprivation", 'Romanian orphan studies',
        'Influence of early attachment on later relationships',
      ],
      'Psychopathology (OCR)': [
        'Definitions of abnormality', 'Characteristics of phobias, depression and OCD',
        'Behavioural approach to explaining and treating phobias',
        'Cognitive approach to explaining and treating depression',
        'Biological approach to explaining and treating OCD',
      ],
      'Approaches in Psychology (OCR)': [
        'Origins of psychology', 'The behaviourist approach', 'Social learning theory',
        'The cognitive approach', 'The biological approach',
        'The psychodynamic approach', 'Humanistic psychology',
      ],
      'Biopsychology (OCR)': [
        'The nervous system', 'Neurons and synaptic transmission', 'The endocrine system',
        'Fight or flight response', 'Localisation of brain function',
        'Lateralisation and split brain research', 'Plasticity and functional recovery',
        'Ways of studying the brain', 'Biological rhythms and sleep',
      ],
      'Research Methods (OCR)': [
        'Experimental methods', 'Sampling techniques', 'Ethical issues',
        'Observation studies', 'Self-report techniques', 'Correlations',
        'Data analysis and statistics', 'Reporting investigations',
      ],
      'Issues and Debates in Psychology (OCR)': [
        'Gender bias in psychology', 'Cultural bias', 'Free will vs determinism',
        'Nature vs nurture', 'Holism vs reductionism',
        'Idiographic vs nomothetic approaches', 'Ethical implications of research',
      ],
    },
    'English Literature': {
      'Poetry (OCR)': [
        'Unseen poetry — analytical techniques', 'Comparing poems — themes and methods',
        'Context and how it shapes meaning', 'Language analysis — imagery and tone',
        'Structure and form in poetry',
      ],
      'Shakespeare (OCR)': [
        'Character analysis and development', 'Themes and their exploration',
        'Shakespearean language and dramatic techniques',
        'Historical and social context', 'Performance and stagecraft',
        'Essay structure for Shakespeare questions',
      ],
      'Prose Fiction (OCR)': [
        'Narrative structure and voice', 'Character motivation and development',
        'Setting and atmosphere', 'Themes across texts',
        "Writer's methods and effects", 'Contextual links to the text',
      ],
      'Drama (OCR)': [
        'Dramatic techniques and conventions', 'Character relationships',
        'Stage directions and performance', 'Themes and social commentary',
        'Comparing dramatic texts',
      ],
      'Essay Skills (OCR)': [
        'Structuring analytical essays', 'Using quotations effectively',
        "Writing about writer's methods", 'Linking context to interpretation',
        'Comparative essay writing', 'Marking criteria and AO breakdown',
      ],
    },
    History: {
      'Germany 1890–1945 (OCR)': [
        'Wilhelmine Germany — political system', 'Impact of WW1 on Germany',
        'The Weimar Republic — strengths and weaknesses', 'Rise of the Nazi Party',
        "Hitler's consolidation of power 1933–34", 'Nazi economic policy',
        'Nazi social policy — youth, women, race', 'The Holocaust', 'Germany in WW2',
      ],
      'Russia 1855–1964 (OCR)': [
        'Alexander II — reform and opposition', 'Alexander III and reaction',
        'Nicholas II and the 1905 Revolution', 'Russia in WW1 and the February Revolution',
        'The October Revolution 1917', 'Lenin and the Civil War',
        "Stalin's rise to power", 'Stalinist terror and the purges',
        'Soviet economy — collectivisation and industrialisation', 'Khrushchev and de-Stalinisation',
      ],
      'Civil Rights USA (OCR)': [
        'Reconstruction and Jim Crow laws', 'NAACP and early civil rights',
        'The New Deal and Black Americans', 'Brown v Board of Education',
        'Montgomery Bus Boycott', 'Sit-ins and Freedom Rides',
        'March on Washington and Civil Rights Act 1964', 'Black Power movement',
        "Women's rights movement", 'Anti-Vietnam protests',
      ],
      'Historical Skills (OCR)': [
        'Source analysis and evaluation', 'Essay planning and structure',
        'Causation and consequence', 'Change and continuity',
        'Significance and interpretation', 'Writing analytical paragraphs',
      ],
    },
    Geography: {
      'Physical Geography — Hazards (OCR)': [
        'Tectonic plate boundaries', 'Earthquakes — causes and effects',
        'Volcanic eruptions — causes and effects', 'Tropical storms — formation and impacts',
        'Climate change — causes and evidence', 'Managing tectonic hazards',
      ],
      'Physical Geography — Landscapes (OCR)': [
        'Coastal processes — erosion and deposition', 'Coastal landforms',
        'Managing coasts — hard and soft engineering', 'Glacial processes',
        'Glacial landforms', 'River processes — erosion, transportation, deposition',
        'River landforms — valleys, meanders, floodplains',
      ],
      'Human Geography — Urban (OCR)': [
        'Urbanisation — causes and trends', 'Urban land use models',
        'Urban challenges in the UK', 'Urban challenges in LICs/NEEs',
        'Urban sustainability', 'Smart cities',
      ],
      'Human Geography — Development (OCR)': [
        'Measuring development', 'Uneven development — causes',
        'Reducing the gap — aid, trade, debt relief',
        'TNCs and their impact', 'Tourism as a development strategy',
      ],
      'Human Geography — Resources (OCR)': [
        'Global resource consumption', 'Water — supply and demand',
        'Food — supply and demand', 'Energy — sustainable resource management',
      ],
      'Geographical Skills (OCR)': [
        'Map skills and OS maps', 'Graphical skills', 'Statistical skills',
        'Fieldwork — geography enquiry', 'Using geographical data',
      ],
    },
  },
  AQA: {
    Biology: {
      'Biological Molecules': [
        'Water and inorganic ions', 'Monomers and polymers', 'Carbohydrates', 'Lipids',
        'Proteins', 'Nucleic acids — DNA structure', 'Nucleic acids — RNA and DNA replication',
        'ATP',
      ],
      'Cells': [
        'Cell structure — eukaryotic cells', 'Cell structure — prokaryotic cells',
        'Cell division — mitosis', 'Cell division — meiosis', 'Cell membranes',
        'Transport across cell membranes', 'Cell recognition and the immune system',
      ],
      'Exchange and Transport': [
        'Surface area to volume ratio', 'Gas exchange — lungs', 'Gas exchange — fish gills',
        'Gas exchange — insects', 'Gas exchange — plants', 'Digestion and absorption',
        'Mass transport — blood and haemoglobin', 'Mass transport — heart', 'Mass transport — plants',
      ],
      'Genetic Information and Variation': [
        'DNA, genes and chromosomes', 'DNA replication', 'Transcription', 'Translation',
        'Mutations and variation', 'Genetic diversity', 'Species and taxonomy', 'Biodiversity',
      ],
      'Energy Transfers': [
        'Photosynthesis — light-dependent reactions', 'Photosynthesis — Calvin cycle',
        'Respiration — glycolysis', 'Respiration — link reaction and Krebs cycle',
        'Respiration — oxidative phosphorylation', 'Energy and ecosystems',
      ],
      'Response to Environment': [
        'Stimuli and receptors', 'The nervous system', 'Synaptic transmission',
        'Muscle contraction', 'Homeostasis', 'Plant responses and hormones',
      ],
      'Genetics, Populations and Evolution': [
        'Inheritance — monohybrid', 'Inheritance — dihybrid', 'Sex linkage',
        'The Hardy-Weinberg principle', 'Variation and selection', 'Speciation',
        'Ecosystems', 'Succession', 'Nutrient cycles',
      ],
      'Gene Expression': [
        'Gene expression and mutation', 'Gene regulation', 'Stem cells and differentiation',
        'Recombinant DNA technology', 'Gene cloning', 'Ethics of genetic technology',
      ],
    },
    Chemistry: {
      'Physical Chemistry': [
        'Atomic structure', 'Amount of substance', 'Bonding', 'Energetics — enthalpy changes',
        'Kinetics', "Chemical equilibria — Le Chatelier's principle", 'Oxidation and reduction',
        'Thermodynamics — entropy and Gibbs energy', 'Rate equations', 'Equilibrium constant Kp',
        'Electrode potentials and electrochemical cells', 'Acids and bases',
      ],
      'Inorganic Chemistry': [
        'Periodicity', 'Group 2 — alkaline earth metals', 'Group 7 — halogens',
        'Period 3 elements and oxides', 'Transition metals', 'Reactions of ions in aqueous solution',
      ],
      'Organic Chemistry': [
        'Introduction to organic chemistry', 'Alkanes', 'Halogenoalkanes', 'Alkenes',
        'Alcohols', 'Organic analysis', 'Optical isomerism', 'Aldehydes and ketones',
        'Carboxylic acids and derivatives', 'Aromatic chemistry', 'Amines',
        'Polymers', 'Amino acids, proteins and DNA', 'Organic synthesis',
        'Nuclear magnetic resonance spectroscopy', 'Chromatography',
      ],
    },
    Physics: {
      'Particles and Radiation': [
        'Atomic structure', 'Stable and unstable nuclei', 'Particles and antiparticles',
        'Particle interactions', 'Classification of particles', 'Quarks and hadrons',
        'Electromagnetic radiation and quantum phenomena',
      ],
      'Waves': [
        'Progressive and stationary waves', 'Refraction and total internal reflection',
        'Diffraction and interference', 'The photoelectric effect', 'Wave-particle duality',
      ],
      'Mechanics and Materials': [
        'Scalars and vectors', 'Moments', 'Motion in a straight line', 'Projectile motion',
        "Newton's laws of motion", 'Momentum', 'Work, energy and power',
        'Conservation of energy', 'Bulk properties of solids', 'The Young modulus',
      ],
      'Electricity': [
        'Basics of electricity', 'Current-voltage characteristics', 'Resistivity',
        "Circuits and Kirchhoff's laws", 'Potential dividers', 'Electromotive force and internal resistance',
      ],
      'Further Mechanics and Thermal Physics': [
        'Circular motion', 'Simple harmonic motion', 'Forced vibrations and resonance',
        'Thermal energy transfer', 'Ideal gases', 'Molecular kinetic theory',
      ],
      'Fields and Their Consequences': [
        'Gravitational fields', 'Electric fields', 'Capacitance', 'Magnetic flux and fields',
        'Electromagnetic induction', 'Alternating currents', 'Transformers',
      ],
      'Nuclear Physics': [
        'Radioactive decay', 'Nuclear instability and radiation', 'Nuclear radius',
        'Mass and energy', 'Induced fission', 'Safety aspects of nuclear fission',
      ],
    },
    Maths: {
      'Pure Mathematics': [
        'Algebra and functions', 'Coordinate geometry', 'Sequences and series',
        'Trigonometry', 'Exponentials and logarithms', 'Differentiation',
        'Integration', 'Numerical methods', 'Vectors',
        'Proof', 'Binomial expansion', 'Parametric equations',
        'Functions', 'Trigonometric functions and identities',
      ],
      'Statistics': [
        'Statistical sampling', 'Data presentation and interpretation',
        'Probability', 'Statistical distributions — binomial',
        'Statistical distributions — normal', 'Statistical hypothesis testing',
        'Correlation and regression',
      ],
      'Mechanics': [
        'Quantities and units', 'Kinematics', "Forces and Newton's laws",
        'Moments', 'Projectiles', 'Friction',
        'Connected particles', 'Impulse and momentum',
      ],
    },
    Psychology: {
      'Social Influence': [
        'Conformity types and explanations', 'Obedience — Milgram studies',
        'Situational variables affecting obedience',
        'Dispositional explanation — authoritarian personality',
        'Resistance to social influence', 'Minority influence and social change',
      ],
      'Memory': [
        'The multi-store model', 'Types of long-term memory', 'The working memory model',
        'Forgetting — interference theory', 'Forgetting — retrieval failure',
        'Eyewitness testimony — factors affecting accuracy', 'Cognitive interview',
      ],
      'Attachment': [
        'Caregiver-infant interactions', 'Stages of attachment — Schaffer',
        'Animal studies of attachment', 'Explanations of attachment — learning theory',
        "Explanations of attachment — Bowlby's monotropic theory",
        'Types of attachment — Strange Situation', 'Cultural variations in attachment',
        "Bowlby's theory of maternal deprivation", 'Romanian orphan studies',
        'Influence of early attachment on later relationships',
      ],
      'Psychopathology': [
        'Definitions of abnormality', 'Characteristics of phobias, depression and OCD',
        'Behavioural approach to explaining phobias',
        'Behavioural approach to treating phobias — systematic desensitisation',
        'Cognitive approach to explaining depression',
        'Cognitive approach to treating depression — CBT',
        'Biological approach to explaining OCD', 'Biological approach to treating OCD',
      ],
      'Approaches': [
        'Origins of psychology', 'The behaviourist approach', 'Social learning theory',
        'The cognitive approach', 'The biological approach',
        'The psychodynamic approach', 'Humanistic psychology',
      ],
      'Biopsychology': [
        'The nervous system', 'Neurons and synaptic transmission', 'The endocrine system',
        'Fight or flight response', 'Localisation of brain function',
        'Lateralisation and split brain research', 'Plasticity and functional recovery',
        'Ways of studying the brain', 'Biological rhythms and sleep',
      ],
      'Research Methods': [
        'Experimental methods', 'Sampling techniques', 'Ethical issues',
        'Observation studies', 'Self-report techniques', 'Correlations',
        'Data analysis and statistics', 'Reporting investigations',
      ],
      'Issues and Debates': [
        'Gender bias in psychology', 'Cultural bias', 'Free will vs determinism',
        'Nature vs nurture', 'Holism vs reductionism',
        'Idiographic vs nomothetic approaches', 'Ethical implications of research',
      ],
    },
    History: {
      'Germany 1890–1945': [
        'Wilhelmine Germany — political system', 'Impact of WW1 on Germany',
        'The Weimar Republic — strengths and weaknesses', 'Rise of the Nazi Party',
        "Hitler's consolidation of power 1933–34", 'Nazi economic policy',
        'Nazi social policy — youth, women, race', 'The Holocaust', 'Germany in WW2',
      ],
      'Tsarist and Communist Russia 1855–1964': [
        'Alexander II — reform and opposition', 'Alexander III and reaction',
        'Nicholas II and the 1905 Revolution', 'Russia in WW1 and the February Revolution',
        'The October Revolution 1917', 'Lenin and the Civil War',
        "Stalin's rise to power", 'Stalinist terror and the purges',
        'Soviet economy — collectivisation and industrialisation', 'Khrushchev and de-Stalinisation',
      ],
      'Civil Rights USA 1865–1992': [
        'Reconstruction and Jim Crow laws', 'NAACP and early civil rights',
        'The New Deal and Black Americans', 'Brown v Board of Education',
        'Montgomery Bus Boycott', 'Sit-ins and Freedom Rides',
        'March on Washington and Civil Rights Act 1964', 'Black Power movement',
        "Women's rights movement", 'Anti-Vietnam protests',
      ],
      'Historical Skills': [
        'Source analysis and evaluation', 'Essay planning and structure',
        'Causation and consequence', 'Change and continuity',
        'Significance and interpretation', 'Writing analytical paragraphs',
      ],
    },
    Geography: {
      'Physical Geography — Hazards': [
        'Tectonic plate boundaries', 'Earthquakes — causes and effects',
        'Volcanic eruptions — causes and effects', 'Tropical storms — formation and impacts',
        'Climate change — causes and evidence', 'Managing tectonic hazards',
      ],
      'Physical Geography — Landscapes': [
        'Coastal processes — erosion and deposition', 'Coastal landforms',
        'Managing coasts — hard and soft engineering', 'Glacial processes', 'Glacial landforms',
        'River processes — erosion, transportation, deposition',
        'River landforms — valleys, meanders, floodplains',
      ],
      'Human Geography — Urban': [
        'Urbanisation — causes and trends', 'Urban land use models',
        'Urban challenges in the UK', 'Urban challenges in LICs/NEEs',
        'Urban sustainability', 'Smart cities',
      ],
      'Human Geography — Development': [
        'Measuring development', 'Uneven development — causes',
        'Reducing the gap — aid, trade, debt relief',
        'TNCs and their impact', 'Tourism as a development strategy',
      ],
      'Human Geography — Resources': [
        'Global resource consumption', 'Water — supply and demand',
        'Food — supply and demand', 'Energy — sustainable resource management',
      ],
      'Geographical Skills': [
        'Map skills and OS maps', 'Graphical skills', 'Statistical skills',
        'Fieldwork — geography enquiry', 'Using geographical data',
      ],
    },
    Economics: {
      'Microeconomics': [
        'Demand — factors and shifts', 'Supply — factors and shifts',
        'Price mechanism and equilibrium', 'Elasticity — PED, PES, YED, XED',
        'Consumer and producer surplus', 'Market failure — externalities',
        'Market failure — public goods and information gaps',
        'Government intervention — taxes and subsidies', 'Competition policy',
      ],
      'Production and Costs': [
        'Production — short run and long run', 'Costs — fixed, variable, average, marginal',
        'Revenue — total, average, marginal', 'Profit maximisation',
        'Economies and diseconomies of scale',
      ],
      'Market Structures': [
        'Perfect competition', 'Monopoly — advantages and disadvantages',
        'Oligopoly — game theory and collusion', 'Monopolistic competition',
        'Contestable markets',
      ],
      'Labour Markets': [
        'Demand for labour — MRP theory', 'Supply of labour and wage determination',
        'Wage differentials', 'Trade unions',
        'Government intervention in labour markets',
      ],
      'Macroeconomics': [
        'GDP and economic growth', 'Inflation — causes and effects',
        'Unemployment — types and causes', 'Balance of payments',
        'Exchange rates', 'Economic cycle — boom and recession',
      ],
      'Policy': [
        'Fiscal policy — taxation and government spending',
        'Monetary policy — interest rates and money supply', 'Supply-side policies',
        'Conflicts between macroeconomic objectives',
        'International trade — comparative advantage',
        'Globalisation — costs and benefits', 'Developing economies',
      ],
    },
    'Business Studies': {
      'Business Fundamentals': [
        'Purpose of business — mission and objectives', 'Stakeholders and their objectives',
        'Business ownership — sole trader, partnership, Ltd, PLC',
        'Business location decisions', 'Business growth — organic and inorganic',
      ],
      'Marketing': [
        'Market research — primary and secondary', 'Market segmentation and targeting',
        'Product — lifecycle and strategies', 'Promotion — above and below the line',
        'Place — distribution channels', 'Digital marketing',
      ],
      'Operations': [
        'Production methods — job, batch, flow', 'Capacity utilisation',
        'Lean production — JIT and Kaizen', 'Quality management',
        'Supply chain management', 'Technology in operations',
      ],
      'Finance': [
        'Sources of finance — internal and external', 'Cash flow management',
        'Break-even analysis', 'Income statements — profit and loss',
        'Balance sheets', 'Financial ratios', 'Investment appraisal — payback and ARR',
      ],
      'Human Resources': [
        'Organisational structure', 'Motivation theories — Taylor, Maslow, Herzberg',
        'Financial and non-financial motivation', 'Leadership styles',
        'Recruitment and selection', 'Training and development',
      ],
      'Strategy': [
        'SWOT analysis', 'PESTLE analysis', 'Competitive advantage — Porter',
        'Ansoff Matrix', 'Boston Matrix',
        'Business ethics and corporate social responsibility', 'Managing change — Kotter',
      ],
    },
    'Computer Science': {
      'Programming Fundamentals': [
        'Data types and variables', 'Selection — if/else statements', 'Iteration — loops',
        'Subroutines — functions and procedures', 'String manipulation',
        'File handling', 'Exception handling',
        'Object-oriented programming — classes and objects', 'Recursion',
      ],
      'Data Structures and Algorithms': [
        'Arrays and lists', 'Stacks and queues', 'Linked lists',
        'Trees and binary search trees', 'Hash tables',
        'Sorting algorithms — bubble, merge, quick',
        'Searching algorithms — linear and binary',
        "Algorithm complexity — Big O notation", "Dijkstra's shortest path algorithm",
      ],
      'Theory of Computation': [
        'Finite state machines', 'Regular expressions', 'Context-free grammars',
        'Turing machines', 'Halting problem', 'Intractable problems', 'Big data',
      ],
      'Computer Systems': [
        'Hardware — CPU components and fetch-decode-execute cycle',
        'Memory — RAM, ROM, cache', 'Secondary storage',
        'Boolean logic — gates and circuits',
        'Signed and unsigned integers', 'Floating point representation',
        'Network topologies', 'Network protocols — TCP/IP, HTTP, FTP',
        'IP addressing and subnetting', 'The internet — DNS, packets',
        'Network security threats', 'Encryption and authentication',
        'Firewalls and network security',
      ],
      'Databases and Software': [
        'Database design — entities and relationships',
        'SQL — SELECT, INSERT, UPDATE, DELETE', 'Normalisation',
        'Software development methodologies — waterfall, agile',
        'Testing — white box and black box',
        'Ethics — privacy, AI, cybercrime', 'Environmental impact of computing',
      ],
    },
    Sociology: {
      'Education': [
        'Role of education — functionalist view', 'Role of education — Marxist view',
        'Hidden curriculum', 'Class differences in achievement — internal factors',
        'Class differences in achievement — external factors',
        'Gender differences in achievement', 'Ethnic differences in achievement',
        'Relationship between education and the economy', 'Independent schools and social class',
      ],
      'Families and Households': [
        'Functionalist view of the family', 'Feminist views of the family',
        'Family diversity', 'Changing patterns of marriage and divorce',
        'Changing roles — conjugal roles and gender',
        'Childhood — changing status', 'Demographic trends — birth rate, death rate, migration',
      ],
      'Crime and Deviance': [
        'Functionalist theories — Durkheim and Merton', 'Subcultural theories',
        'Marxist theories of crime', 'Interactionist theories — labelling',
        'Right and left realism', 'Gender and crime', 'Ethnicity and crime',
        'Globalisation and crime', 'Control theories', 'Media and moral panics',
      ],
      'Research Methods': [
        'Quantitative vs qualitative data', 'Questionnaires and interviews',
        'Observation methods', 'Experiments',
        'Secondary data — official statistics and documents',
        'Research design — reliability and validity', 'Sampling methods',
        'Ethics in sociological research',
      ],
      'Theory and Methods': [
        'Functionalism — key ideas', 'Marxism — key ideas',
        'Feminism — types and key ideas', 'Interactionism and interpretivism',
        'Postmodernism', 'Modernity and postmodernity', 'Sociology and science',
      ],
      'Beliefs in Society': [
        'Religion as a conservative force', 'Religion as a force for change',
        'Secularisation debate', 'New religious movements',
        'Religious organisations — churches, sects, cults',
        'Globalisation and religion', 'Religion and social groups — class, gender, ethnicity',
      ],
    },
    'English Literature': {
      'Poetry': [
        'Unseen poetry — analytical techniques', 'Power and conflict cluster poems',
        'Comparing poems — themes and methods', 'Context and how it shapes meaning',
        'Language analysis — imagery and tone', 'Structure and form in poetry',
      ],
      'Shakespeare': [
        'Character analysis and development', 'Themes and their exploration',
        'Shakespearean language and dramatic techniques',
        'Historical and social context', 'Performance and stagecraft',
        'Essay structure for Shakespeare questions',
      ],
      'Prose': [
        'Narrative structure and voice', 'Character motivation and development',
        'Setting and atmosphere', 'Themes across texts',
        "Writer's methods and effects", 'Contextual links to the text',
      ],
      'Drama': [
        'Dramatic techniques and conventions', 'Character relationships',
        'Stage directions and performance', 'Themes and social commentary',
        'Comparing dramatic texts',
      ],
      'Essay Skills': [
        'Structuring analytical essays', 'Using quotations effectively',
        "Writing about writer's methods", 'Linking context to interpretation',
        'Comparative essay writing', 'Marking criteria and AO breakdown',
      ],
    },
    'Further Maths': {
      'Pure — Proof and Algebra': [
        'Mathematical induction', 'Complex numbers — Cartesian form',
        'Complex numbers — modulus-argument form', "Complex numbers — De Moivre's theorem",
        'Roots of polynomials', 'Matrices — operations and transformations',
        'Matrices — determinants and inverses', 'Linear transformations',
      ],
      'Pure — Calculus': [
        'Improper integrals', 'Integration using reduction formulae',
        'Arc length and surface area', 'Differential equations — first order',
        'Differential equations — second order', 'Maclaurin and Taylor series',
        "Limits and L'Hôpital's rule",
      ],
      'Pure — Coordinate Systems': [
        'Parabolas, ellipses and hyperbolas', 'Polar coordinates', 'Hyperbolic functions',
      ],
      'Pure — Vectors': [
        'Vector equations of lines and planes', 'Angles between lines and planes',
        'Distances in 3D',
      ],
      'Statistics (Further)': [
        'Probability distributions — Poisson, geometric, negative binomial',
        'Hypothesis testing — chi squared', 'Central limit theorem',
        'Confidence intervals', 'Type I and Type II errors',
        'Probability generating functions',
      ],
      'Mechanics (Further)': [
        'Momentum and impulse', "Elastic strings and springs — Hooke's law",
        'Energy methods — work-energy theorem',
        'Circular motion — horizontal and vertical', 'Centres of mass', 'Dimensional analysis',
      ],
    },
    Politics: {
      'UK Politics': [
        'Democracy — direct and representative', 'Suffrage and voting behaviour',
        'Electoral systems — FPTP, PR, AV', 'Political parties — functions and funding',
        'Pressure groups and influence', 'Rights in the UK — civil liberties',
      ],
      'UK Government': [
        'The Constitution — nature and sources', 'Constitutional reform since 1997',
        'Parliament — House of Commons and Lords', 'Prime Minister — powers and limitations',
        'Cabinet government and collective responsibility',
        'The judiciary — independence and Supreme Court',
        'Devolution — Scotland, Wales, Northern Ireland',
      ],
      'US Politics': [
        'The Constitution — separation of powers', 'Federalism — federal vs state powers',
        'The Electoral College and elections', 'Congress — structure and functions',
        'The President — powers and limitations',
        'The Supreme Court — role and significance', 'Bipartisanship and gridlock',
      ],
      'Political Ideas': [
        'Conservatism — key principles and thinkers', 'Liberalism — key principles and thinkers',
        'Socialism — key principles and thinkers', 'Feminism — waves and key ideas',
        'Nationalism — types and examples', 'Multiculturalism',
      ],
      'Comparative Politics': [
        'Comparing UK and US systems', 'Executive power comparison',
        'Legislative power comparison', 'Judicial power comparison',
        'Rights and freedoms comparison',
      ],
    },
    Law: {
      'English Legal System': [
        'Sources of law — legislation', 'Parliamentary supremacy and law reform',
        'Delegated legislation', 'Statutory interpretation',
        'Judicial precedent — ratio decidendi, obiter dicta',
        'Courts and their jurisdiction',
        'The legal professions — solicitors and barristers',
        'Access to justice — legal aid',
      ],
      'Criminal Law': [
        'Actus reus — voluntary acts and omissions', 'Mens rea — intention and recklessness',
        'Strict liability', 'Causation', 'Murder — definition and elements',
        'Voluntary manslaughter — loss of control, diminished responsibility',
        'Involuntary manslaughter', 'Assault and battery', 'ABH and GBH',
        'Theft and robbery', 'Fraud',
        'Defences — self-defence, duress, insanity, intoxication',
      ],
      'Contract Law': [
        'Formation — offer, acceptance, consideration',
        'Intention to create legal relations',
        'Terms of a contract — express and implied', 'Exclusion clauses',
        'Vitiating factors — misrepresentation, duress',
        'Breach of contract',
        'Remedies — damages, specific performance, injunction',
      ],
      'Tort Law': [
        'Negligence — duty of care and breach', 'Occupiers liability',
        'Nuisance — private and public', 'Rylands v Fletcher',
        'Vicarious liability', 'Remedies in tort',
      ],
      'Human Rights': [
        'Human Rights Act 1998', 'Key Articles — 2, 3, 5, 6, 8, 10, 11',
        'Balancing competing rights', 'Challenging human rights violations',
      ],
    },
  },
  Edexcel: {
    Biology: {
      'Topic 1: Biological Molecules': [
        'Biochemical tests for biological molecules', 'Monomers, polymers and condensation',
        'Carbohydrates', 'Lipids', 'Proteins and amino acids',
        'Enzyme action and inhibition', 'Factors affecting enzyme activity',
        'DNA and RNA structure', 'DNA replication', 'ATP',
      ],
      'Topic 2: Cells and Viruses': [
        'Eukaryotic cell structure', 'Prokaryotic cell structure', 'Viruses',
        'Cell cycle and mitosis', 'Cell differentiation and organisation',
        'Stem cells', 'Cell membranes', 'Diffusion, osmosis and active transport',
      ],
      'Topic 3: Classification and Biodiversity': [
        'Classification systems', 'Phylogenetics and evolutionary relationships',
        'Biodiversity indices', 'Conservation and sustainability',
      ],
      'Topic 4: Exchange and Transport': [
        'Surface area to volume ratio', 'Gas exchange', 'Digestion and absorption',
        'Haemoglobin and oxygen transport', 'The heart and cardiac cycle',
        'Blood vessels', 'Transport in plants — xylem', 'Transport in plants — phloem',
      ],
      'Topic 5: Energy for Biological Processes': [
        'Photosynthesis — light-dependent stage', 'Photosynthesis — Calvin cycle',
        'Aerobic respiration — glycolysis', 'Aerobic respiration — Krebs cycle',
        'Aerobic respiration — electron transport chain', 'Anaerobic respiration',
      ],
      'Topic 6: Microbiology and Immunity': [
        'Bacteria and viruses as pathogens', 'Culturing microorganisms',
        'Non-specific immune response', 'The specific immune response',
        'Vaccines and monoclonal antibodies',
      ],
      'Topic 7: Modern Genetics': [
        'Gene structure', 'Mutations', 'Genetic screening', 'Gene therapy',
        'PCR and gel electrophoresis', 'Genetic engineering', 'DNA profiling',
      ],
      'Topic 8: Origins of Genetic Variation': [
        'Meiosis and genetic variation', 'Crossing over and independent assortment',
        'Monohybrid inheritance', 'Dihybrid inheritance', 'Sex linkage',
        'Phenotype and environmental factors', 'Population genetics and Hardy-Weinberg',
      ],
      'Topic 9: Control Systems': [
        'Nervous system', 'The neurone and action potential', 'Synaptic transmission',
        'Muscle contraction', 'Homeostasis', 'Thermoregulation', 'Blood glucose control',
        'Plant hormones and responses',
      ],
      'Topic 10: Ecosystems': [
        'Ecosystems and energy flow', 'Nutrient cycles — nitrogen and carbon',
        'Population dynamics', 'Succession', 'Conservation',
        'Human impacts on ecosystems',
      ],
    },
    Chemistry: {
      'Topic 1: Atomic Structure and the Periodic Table': [
        'Atomic structure and isotopes', 'Electronic configuration', 'The periodic table',
        'Periodic trends', 'Ionisation energies',
      ],
      'Topic 2: Bonding and Structure': [
        'Ionic bonding', 'Covalent bonding', 'Metallic bonding',
        'Intermolecular forces', 'Properties of substances', 'VSEPR theory and molecular shapes',
      ],
      'Topic 3: Redox Chemistry and Groups 1, 2 and 17': [
        'Redox reactions and oxidation numbers', 'Group 1 — alkali metals',
        'Group 2 — alkaline earth metals', 'Group 17 — halogens',
      ],
      'Topic 4: Inorganic Chemistry and the Periodic Table': [
        'Period 3 elements and oxides', 'Period 3 chlorides',
        'Transition metals — properties', 'Transition metals — complex ions',
        'Reactions of ions in aqueous solution',
      ],
      'Topic 5: Formulae, Equations and Amounts of Substance': [
        'Relative atomic and molecular masses', 'The mole concept', 'Empirical and molecular formulae',
        'Balancing equations', 'Concentration and titrations', 'Gas volumes',
      ],
      'Topic 6: Organic Chemistry I': [
        'Introduction to organic chemistry', 'Alkanes — structure and reactions',
        'Alkenes — addition reactions', 'Halogenoalkanes', 'Alcohols',
        'Analytical techniques — mass spectrometry and infrared',
      ],
      'Topic 7: Modern Analytical Techniques I': [
        'Mass spectrometry', 'Infrared spectroscopy', 'Chromatography',
      ],
      'Topic 8: Energetics and Kinetics': [
        'Enthalpy changes', "Hess's law", 'Bond enthalpies',
        'Reaction rates and collision theory', 'Activation energy and catalysis',
        'Rate equations', 'Arrhenius equation',
      ],
      'Topic 9: Equilibrium, Acids and Bases': [
        "Dynamic equilibrium and Le Chatelier's principle", 'Equilibrium constants Kc and Kp',
        'Brønsted-Lowry acids and bases', 'pH calculations', 'Weak acids and Ka',
        'Buffers', 'Titration curves and indicators',
      ],
      'Topic 10: Organic Chemistry II': [
        'Carbonyl compounds — aldehydes and ketones', 'Carboxylic acids and derivatives',
        'Aromatic chemistry — benzene', 'Amines', 'Amino acids and proteins',
        'Polymers — addition and condensation',
      ],
      'Topic 11: Modern Analytical Techniques II': [
        'NMR spectroscopy', '13C and 1H NMR', 'Combined techniques for structure determination',
      ],
      'Topic 12: Transition Metals': [
        'Electronic configuration of transition metals', 'Catalytic behaviour',
        'Ligands and complex ions', 'Colours of complex ions', 'Redox chemistry',
      ],
    },
    Physics: {
      'Topic 1: Working as a Physicist': [
        'SI units and dimensions', 'Uncertainties and errors', 'Graphs and data analysis',
      ],
      'Topic 2: Mechanics': [
        'Scalars and vectors', 'Kinematics — equations of motion', 'Projectile motion',
        "Newton's laws of motion", 'Momentum and impulse', 'Work, energy and power',
        'Conservation of energy', 'Circular motion',
      ],
      'Topic 3: Electric Circuits': [
        'Current, potential difference and resistance', 'I-V characteristics', 'Resistivity',
        "Kirchhoff's laws", 'Potential dividers', 'Internal resistance and EMF',
        'Capacitors — charge and discharge',
      ],
      'Topic 4: Materials': [
        'Density', "Hooke's law and springs", 'Stress, strain and Young modulus',
        'Elastic and plastic deformation', 'Stress-strain graphs',
      ],
      'Topic 5: Waves and Particle Nature of Light': [
        'Progressive waves', 'Wave properties — reflection, refraction and diffraction',
        'Superposition and interference', 'Stationary waves', 'Diffraction gratings',
        'Refractive index and total internal reflection', 'The photoelectric effect',
        'Wave-particle duality', 'Electron diffraction',
      ],
      'Topic 6: Further Mechanics': [
        'Simple harmonic motion', 'Energy in SHM', 'Resonance and damping',
        'Gravitational fields', "Satellite motion and Kepler's laws",
      ],
      'Topic 7: Electric and Magnetic Fields': [
        'Electric fields', "Coulomb's law", 'Electric potential', 'Capacitance',
        'Magnetic fields', 'Force on a current-carrying conductor', 'Electromagnetic induction',
        "Lenz's law and Faraday's law", 'Alternating current', 'Transformers',
      ],
      'Topic 8: Nuclear and Particle Physics': [
        'Atomic structure and the nucleus', 'Radioactive decay — types',
        'Radioactive decay — equations and half-life', 'Nuclear fission and fusion',
        'Mass-energy equivalence', 'Particle physics — fundamental particles',
        'Feynman diagrams',
      ],
    },
    Maths: {
      'Pure Mathematics 1': [
        'Algebra and functions — indices and surds', 'Quadratics and completing the square',
        'Equations and inequalities', 'Coordinate geometry — straight lines',
        'Coordinate geometry — circles', 'Polynomials and factor theorem',
        'Binomial expansion', 'Trigonometry — sine and cosine rules',
        'Trigonometry — radians', 'Exponentials and logarithms',
        'Differentiation — from first principles', 'Differentiation — standard results',
        'Integration — definite and indefinite',
      ],
      'Pure Mathematics 2': [
        'Algebraic methods — proof', 'Functions and graphs', 'Sequences and series',
        'Parametric equations', 'Implicit differentiation',
        'Further trigonometry — identities', 'Further integration — by parts and substitution',
        'Differential equations', 'Numerical methods — Newton-Raphson',
        'Vectors in 3D',
      ],
      'Statistics': [
        'Statistical sampling', 'Data representation', 'Measures of location and spread',
        'Correlation and regression', 'Probability', 'Binomial distribution',
        'Normal distribution', 'Hypothesis testing',
      ],
      'Mechanics': [
        'Modelling in mechanics', 'Kinematics in 1D', 'Kinematics in 2D',
        "Forces and Newton's laws", 'Statics and moments',
        'Friction', 'Momentum', 'Work, energy and power',
      ],
    },
    Psychology: {
      'Social Psychology (Edexcel)': [
        'Conformity types and explanations', 'Obedience — Milgram studies',
        'Situational variables affecting obedience',
        'Dispositional explanation — authoritarian personality',
        'Resistance to social influence', 'Minority influence and social change',
      ],
      'Cognitive Psychology (Edexcel)': [
        'The multi-store model', 'Types of long-term memory', 'The working memory model',
        'Forgetting — interference theory', 'Forgetting — retrieval failure',
        'Eyewitness testimony — factors affecting accuracy', 'Cognitive interview',
      ],
      'Developmental Psychology (Edexcel)': [
        'Caregiver-infant interactions', 'Stages of attachment — Schaffer',
        'Animal studies of attachment', 'Explanations of attachment — learning theory',
        "Explanations of attachment — Bowlby's monotropic theory",
        'Types of attachment — Strange Situation', 'Cultural variations in attachment',
        "Bowlby's theory of maternal deprivation", 'Romanian orphan studies',
        'Influence of early attachment on later relationships',
      ],
      'Psychopathology (Edexcel)': [
        'Definitions of abnormality', 'Characteristics of phobias, depression and OCD',
        'Behavioural approach to explaining and treating phobias',
        'Cognitive approach to explaining and treating depression',
        'Biological approach to explaining and treating OCD',
      ],
      'Approaches in Psychology (Edexcel)': [
        'Origins of psychology', 'The behaviourist approach', 'Social learning theory',
        'The cognitive approach', 'The biological approach',
        'The psychodynamic approach', 'Humanistic psychology',
      ],
      'Biopsychology (Edexcel)': [
        'The nervous system', 'Neurons and synaptic transmission', 'The endocrine system',
        'Fight or flight response', 'Localisation of brain function',
        'Lateralisation and split brain research', 'Plasticity and functional recovery',
        'Ways of studying the brain', 'Biological rhythms and sleep',
      ],
      'Research Methods (Edexcel)': [
        'Experimental methods', 'Sampling techniques', 'Ethical issues',
        'Observation studies', 'Self-report techniques', 'Correlations',
        'Data analysis and statistics', 'Reporting investigations',
      ],
      'Issues and Debates (Edexcel)': [
        'Gender bias in psychology', 'Cultural bias', 'Free will vs determinism',
        'Nature vs nurture', 'Holism vs reductionism',
        'Idiographic vs nomothetic approaches', 'Ethical implications of research',
      ],
    },
    History: {
      'Germany 1890–1945 (Edexcel)': [
        'Wilhelmine Germany — political system', 'Impact of WW1 on Germany',
        'The Weimar Republic — strengths and weaknesses', 'Rise of the Nazi Party',
        "Hitler's consolidation of power 1933–34", 'Nazi economic policy',
        'Nazi social policy — youth, women, race', 'The Holocaust', 'Germany in WW2',
      ],
      'Tsarist and Communist Russia (Edexcel)': [
        'Alexander II — reform and opposition', 'Alexander III and reaction',
        'Nicholas II and the 1905 Revolution', 'Russia in WW1 and the February Revolution',
        'The October Revolution 1917', 'Lenin and the Civil War',
        "Stalin's rise to power", 'Stalinist terror and the purges',
        'Soviet economy — collectivisation and industrialisation', 'Khrushchev and de-Stalinisation',
      ],
      'Civil Rights USA (Edexcel)': [
        'Reconstruction and Jim Crow laws', 'NAACP and early civil rights',
        'The New Deal and Black Americans', 'Brown v Board of Education',
        'Montgomery Bus Boycott', 'Sit-ins and Freedom Rides',
        'March on Washington and Civil Rights Act 1964', 'Black Power movement',
        "Women's rights movement", 'Anti-Vietnam protests',
      ],
      'Historical Skills (Edexcel)': [
        'Source analysis and evaluation', 'Essay planning and structure',
        'Causation and consequence', 'Change and continuity',
        'Significance and interpretation', 'Writing analytical paragraphs',
      ],
    },
    Geography: {
      'Physical Geography — Hazards (Edexcel)': [
        'Tectonic plate boundaries', 'Earthquakes — causes and effects',
        'Volcanic eruptions — causes and effects', 'Tropical storms — formation and impacts',
        'Climate change — causes and evidence', 'Managing tectonic hazards',
      ],
      'Physical Geography — Landscapes (Edexcel)': [
        'Coastal processes — erosion and deposition', 'Coastal landforms',
        'Managing coasts — hard and soft engineering', 'Glacial processes', 'Glacial landforms',
        'River processes — erosion, transportation, deposition',
        'River landforms — valleys, meanders, floodplains',
      ],
      'Human Geography — Urban (Edexcel)': [
        'Urbanisation — causes and trends', 'Urban land use models',
        'Urban challenges in the UK', 'Urban challenges in LICs/NEEs',
        'Urban sustainability', 'Smart cities',
      ],
      'Human Geography — Development (Edexcel)': [
        'Measuring development', 'Uneven development — causes',
        'Reducing the gap — aid, trade, debt relief',
        'TNCs and their impact', 'Tourism as a development strategy',
      ],
      'Human Geography — Resources (Edexcel)': [
        'Global resource consumption', 'Water — supply and demand',
        'Food — supply and demand', 'Energy — sustainable resource management',
      ],
      'Geographical Skills (Edexcel)': [
        'Map skills and OS maps', 'Graphical skills', 'Statistical skills',
        'Fieldwork — geography enquiry', 'Using geographical data',
      ],
    },
    Economics: {
      'Microeconomics (Edexcel)': [
        'Demand — factors and shifts', 'Supply — factors and shifts',
        'Price mechanism and equilibrium', 'Elasticity — PED, PES, YED, XED',
        'Consumer and producer surplus', 'Market failure — externalities',
        'Market failure — public goods and information gaps',
        'Government intervention — taxes and subsidies', 'Competition policy',
      ],
      'Production and Costs (Edexcel)': [
        'Production — short run and long run', 'Costs — fixed, variable, average, marginal',
        'Revenue — total, average, marginal', 'Profit maximisation',
        'Economies and diseconomies of scale',
      ],
      'Market Structures (Edexcel)': [
        'Perfect competition', 'Monopoly — advantages and disadvantages',
        'Oligopoly — game theory and collusion', 'Monopolistic competition',
        'Contestable markets',
      ],
      'Labour Markets (Edexcel)': [
        'Demand for labour — MRP theory', 'Supply of labour and wage determination',
        'Wage differentials', 'Trade unions',
        'Government intervention in labour markets',
      ],
      'Macroeconomics (Edexcel)': [
        'GDP and economic growth', 'Inflation — causes and effects',
        'Unemployment — types and causes', 'Balance of payments',
        'Exchange rates', 'Economic cycle — boom and recession',
      ],
      'Policy (Edexcel)': [
        'Fiscal policy — taxation and government spending',
        'Monetary policy — interest rates and money supply', 'Supply-side policies',
        'Conflicts between macroeconomic objectives',
        'International trade — comparative advantage',
        'Globalisation — costs and benefits', 'Developing economies',
      ],
    },
    'Business Studies': {
      'Business Fundamentals (Edexcel)': [
        'Purpose of business — mission and objectives', 'Stakeholders and their objectives',
        'Business ownership — sole trader, partnership, Ltd, PLC',
        'Business location decisions', 'Business growth — organic and inorganic',
      ],
      'Marketing (Edexcel)': [
        'Market research — primary and secondary', 'Market segmentation and targeting',
        'Product — lifecycle and strategies', 'Promotion — above and below the line',
        'Place — distribution channels', 'Digital marketing',
      ],
      'Operations (Edexcel)': [
        'Production methods — job, batch, flow', 'Capacity utilisation',
        'Lean production — JIT and Kaizen', 'Quality management',
        'Supply chain management', 'Technology in operations',
      ],
      'Finance (Edexcel)': [
        'Sources of finance — internal and external', 'Cash flow management',
        'Break-even analysis', 'Income statements — profit and loss',
        'Balance sheets', 'Financial ratios', 'Investment appraisal — payback and ARR',
      ],
      'Human Resources (Edexcel)': [
        'Organisational structure', 'Motivation theories — Taylor, Maslow, Herzberg',
        'Financial and non-financial motivation', 'Leadership styles',
        'Recruitment and selection', 'Training and development',
      ],
      'Strategy (Edexcel)': [
        'SWOT analysis', 'PESTLE analysis', 'Competitive advantage — Porter',
        'Ansoff Matrix', 'Boston Matrix',
        'Business ethics and corporate social responsibility', 'Managing change — Kotter',
      ],
    },
  },
};

const EXAM_BOARDS = ['OCR', 'AQA', 'Edexcel'] as const;
type ExamBoard = typeof EXAM_BOARDS[number];

const SUBJECTS_BY_BOARD: Record<ExamBoard, string[]> = {
  OCR: ['Biology', 'Psychology', 'English Literature', 'History', 'Geography'],
  AQA: ['Biology', 'Chemistry', 'Physics', 'Maths', 'English Literature', 'Psychology', 'History', 'Geography', 'Economics', 'Business Studies', 'Computer Science', 'Sociology', 'Further Maths', 'Law', 'Politics'],
  Edexcel: ['Biology', 'Chemistry', 'Physics', 'Maths', 'Psychology', 'History', 'Geography', 'Economics', 'Business Studies'],
};

const ALL_SUBJECTS = ['Biology', 'Chemistry', 'Physics', 'Maths', 'English Literature', 'Psychology', 'History', 'Geography', 'Economics', 'Business Studies', 'Computer Science', 'Sociology', 'Further Maths', 'Law', 'Politics'];

function makeTopicKey(board: string, subject: string, topic: string) {
  return `${board}|${subject}|${topic}`;
}

function renderMarkdown(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^### (.*?)$/gm, '<strong style="display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
    .replace(/^## (.*?)$/gm, '<strong style="display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
    .replace(/^# (.*?)$/gm, '<strong style="display:block;margin-top:12px;margin-bottom:4px">$1</strong>')
    .replace(/^---$/gm, '<hr style="border:none;border-top:1px solid #e5e7eb;margin:10px 0"/>')
    .replace(/\n/g, '<br/>');
}

export default function TopicsPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState('');
  const [board, setBoard] = useState<ExamBoard>('AQA');
  const [subject, setSubject] = useState('Biology');
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState<string | null>(null);
  const [userId, setUserId] = useState('');
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [generatingNotes, setGeneratingNotes] = useState<string | null>(null);
  const supabase = createClient();

  const availableSubjects = SUBJECTS_BY_BOARD[board];
  const currentTopics = TOPICS[board]?.[subject] ?? null;
  const allCurrentTopics = currentTopics ? Object.values(currentTopics).flat() : [];
  const completedInView = allCurrentTopics.filter(t => completed.has(makeTopicKey(board, subject, t))).length;
  const progress = allCurrentTopics.length > 0 ? Math.round((completedInView / allCurrentTopics.length) * 100) : 0;

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push('/login'); return; }
      setUserId(user.id);
      setUserEmail(user.email ?? '');
      const { data } = await supabase.from('topic_progress').select('topic_key').eq('user_id', user.id).eq('completed', true);
      if (data) setCompleted(new Set(data.map((d: { topic_key: string }) => d.topic_key)));
    };
    init();
  }, []);

  useEffect(() => {
    if (!userId) return;
    const topics = TOPICS[board]?.[subject] ? Object.values(TOPICS[board][subject]).flat() : [];
    const topicKeys = topics.map(t => makeTopicKey(board, subject, t));
    if (topicKeys.length === 0) return;

    supabase.from('topic_notes').select('topic_key, notes').in('topic_key', topicKeys).then(({ data }) => {
      if (data) {
        const notesMap: Record<string, string> = {};
        (data as { topic_key: string; notes: string }[]).forEach(d => { notesMap[d.topic_key] = d.notes; });
        setNotes(prev => ({ ...prev, ...notesMap }));
      }
    });
  }, [board, subject, userId]);

  const handleBoardChange = (newBoard: ExamBoard) => {
    setBoard(newBoard);
    setExpandedTopic(null);
    const subjects = SUBJECTS_BY_BOARD[newBoard];
    if (!subjects.includes(subject)) setSubject(subjects[0]);
  };

  const handleTopicClick = (topic: string) => {
    const key = makeTopicKey(board, subject, topic);
    setExpandedTopic(prev => prev === key ? null : key);
  };

  const generateNotes = async (topic: string) => {
    const topicKey = makeTopicKey(board, subject, topic);
    setGeneratingNotes(topicKey);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Create concise A-Level revision notes for ${topic} in ${board} ${subject}. Format as: Key concepts (3-5 bullet points with [1] next to mark-worthy points), Key terminology (bold terms with one-line definitions), Common exam mistakes (2-3 points), Examiner tips (2 points). Keep it focused and exam-ready.`,
          examBoard: board, subject, topic,
        }),
      });
      const data = await res.json();
      const generated: string = data.reply;
      await supabase.from('topic_notes').upsert({ topic_key: topicKey, notes: generated }, { onConflict: 'topic_key' });
      setNotes(prev => ({ ...prev, [topicKey]: generated }));
    } catch (e) {
      console.error('Failed to generate notes:', e);
    } finally {
      setGeneratingNotes(null);
    }
  };

  const toggleTopic = async (topic: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const topicKey = makeTopicKey(board, subject, topic);
    setSaving(topicKey);
    const isCompleted = completed.has(topicKey);
    const newCompleted = new Set(completed);
    if (isCompleted) { newCompleted.delete(topicKey); } else { newCompleted.add(topicKey); }
    setCompleted(newCompleted);
    await supabase.from('topic_progress').upsert({ user_id: user.id, topic_key: topicKey, completed: !isCompleted }, { onConflict: 'user_id,topic_key' });
    setSaving(null);
  };

  const selectStyle: React.CSSProperties = {
    padding: '8px 12px', borderRadius: '8px', border: '1px solid #d1d5db',
    fontSize: '14px', background: 'white', color: '#1f2937',
    cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
  };

  return (
    <>
      <Sidebar userEmail={userEmail} />
      <div className="main-content" style={{ fontFamily: 'system-ui, sans-serif', padding: '32px' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '22px', fontWeight: '600', color: '#1f2937', marginBottom: '4px' }}>📋 Spec Tracker</h1>
        <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '24px' }}>Click a topic to expand notes and mark it complete</p>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '28px', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#6b7280', marginBottom: '4px' }}>Exam Board</label>
            <select value={board} onChange={e => handleBoardChange(e.target.value as ExamBoard)} style={selectStyle}>
              {EXAM_BOARDS.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', color: '#6b7280', marginBottom: '4px' }}>Subject</label>
            <select value={subject} onChange={e => { setSubject(e.target.value); setExpandedTopic(null); }} style={selectStyle}>
              {ALL_SUBJECTS.map(s => (
                <option key={s} value={s} disabled={!availableSubjects.includes(s)}>
                  {s}{!availableSubjects.includes(s) ? ' (coming soon)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!currentTopics ? (
          <div style={{ textAlign: 'center', padding: '48px 24px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>🚧</div>
            <p style={{ fontWeight: '600', color: '#1f2937', fontSize: '16px', marginBottom: '4px' }}>{board} {subject} coming soon</p>
            <p style={{ color: '#6b7280', fontSize: '14px' }}>We&apos;re working on adding this spec. Try another board or subject for now.</p>
          </div>
        ) : (
          <>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 20px', marginBottom: '28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937' }}>Overall progress</span>
                <span style={{ fontSize: '14px', fontWeight: '600', color: '#2563eb' }}>{completedInView}/{allCurrentTopics.length} topics</span>
              </div>
              <div style={{ background: '#e2e8f0', borderRadius: '20px', height: '10px', overflow: 'hidden' }}>
                <div style={{ background: '#2563eb', height: '100%', width: `${progress}%`, borderRadius: '20px', transition: 'width 0.3s' }} />
              </div>
              <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '6px' }}>{progress}% complete</p>
            </div>

            {Object.entries(currentTopics).map(([module, topics]) => {
              const moduleCompleted = topics.filter(t => completed.has(makeTopicKey(board, subject, t))).length;
              return (
                <div key={module} style={{ marginBottom: '28px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <h2 style={{ fontSize: '15px', fontWeight: '600', color: '#1f2937', margin: 0 }}>{module}</h2>
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>{moduleCompleted}/{topics.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {topics.map(t => {
                      const key = makeTopicKey(board, subject, t);
                      const done = completed.has(key);
                      const isExpanded = expandedTopic === key;
                      const topicNotes = notes[key];
                      const isGenerating = generatingNotes === key;
                      const isSaving = saving === key;

                      return (
                        <div key={t}>
                          {/* Clickable header row */}
                          <div
                            onClick={() => handleTopicClick(t)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: '12px',
                              padding: '10px 14px',
                              borderRadius: isExpanded ? '10px 10px 0 0' : '10px',
                              border: `1px solid ${isExpanded ? '#bfdbfe' : done ? '#bbf7d0' : '#e5e7eb'}`,
                              borderBottom: isExpanded ? '1px solid #e5e7eb' : undefined,
                              background: isExpanded ? '#eff6ff' : done ? '#f0fdf4' : 'white',
                              cursor: 'pointer',
                              transition: 'background 0.1s',
                            }}
                          >
                            <span style={{ flex: 1, fontSize: '14px', color: done ? '#15803d' : '#374151' }}>{t}</span>
                            {done && !isExpanded && (
                              <span style={{ fontSize: '11px', background: '#dcfce7', color: '#16a34a', borderRadius: '20px', padding: '2px 8px', fontWeight: '600', flexShrink: 0 }}>Completed ✓</span>
                            )}
                            <span style={{ fontSize: '10px', color: '#9ca3af', flexShrink: 0 }}>{isExpanded ? '▲' : '▼'}</span>
                          </div>

                          {/* Expanded content */}
                          {isExpanded && (
                            <div style={{ border: '1px solid #bfdbfe', borderTop: 'none', borderRadius: '0 0 10px 10px', background: '#fafafa', padding: '16px 18px' }}>
                              <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#1f2937', marginTop: 0, marginBottom: '14px' }}>{t}</h3>

                              {isGenerating ? (
                                <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280', fontSize: '14px' }}>
                                  ✨ Generating revision notes...
                                </div>
                              ) : topicNotes ? (
                                <div style={{ fontSize: '14px', color: '#1f2937', lineHeight: '1.7', marginBottom: '16px' }}>
                                  <span dangerouslySetInnerHTML={{ __html: renderMarkdown(topicNotes) }} />
                                </div>
                              ) : (
                                <div style={{ marginBottom: '16px', padding: '14px', background: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd' }}>
                                  <p style={{ fontSize: '13px', color: '#0369a1', marginTop: 0, marginBottom: '10px' }}>No revision notes yet for this topic.</p>
                                  <button
                                    onClick={e => { e.stopPropagation(); generateNotes(t); }}
                                    style={{ background: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer', fontWeight: '500' }}
                                  >
                                    ✨ Generate revision notes
                                  </button>
                                </div>
                              )}

                              <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                {done ? (
                                  <>
                                    <span style={{ background: '#dcfce7', color: '#16a34a', borderRadius: '20px', padding: '5px 14px', fontSize: '13px', fontWeight: '600', flexShrink: 0 }}>✓ Completed</span>
                                    <button
                                      onClick={e => { e.stopPropagation(); toggleTopic(t); }}
                                      disabled={isSaving}
                                      style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                                    >
                                      {isSaving ? 'Saving...' : 'Review again'}
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    onClick={e => { e.stopPropagation(); toggleTopic(t); }}
                                    disabled={isSaving}
                                    style={{ background: isSaving ? '#86efac' : '#16a34a', color: 'white', border: 'none', borderRadius: '8px', padding: '10px 20px', fontSize: '14px', cursor: isSaving ? 'default' : 'pointer', fontWeight: '500' }}
                                  >
                                    {isSaving ? 'Saving...' : 'Mark as complete ✓'}
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
      </div>
    </>
  );
}
