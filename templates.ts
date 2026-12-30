import type { TemplateItem, TutorialItem } from '../types/studio';
import heroArtImg from '../assets/images/mosunus_hero_art_1798570643993.jpg';
import portraitArtImg from '../assets/images/template_portrait_1798570644588.jpg';
import landscapeArtImg from '../assets/images/template_landscape_1798570644164.jpg';
import botanicalArtImg from '../assets/images/template_botanical_1798570645326.jpg';
import conceptArtImg from '../assets/images/template_concept_1798570644593.jpg';

export const HERO_ART_URL = heroArtImg;
export const PORTRAIT_ART_URL = portraitArtImg;
export const LANDSCAPE_ART_URL = landscapeArtImg;
export const BOTANICAL_ART_URL = botanicalArtImg;
export const CONCEPT_ART_URL = conceptArtImg;

export const CANVAS_SIZE_PRESETS = [
  { label: '512 × 512', width: 512, height: 512, note: 'Icons & pixel art' },
  { label: '1024 × 1024', width: 1024, height: 1024, note: 'Square illustration' },
  { label: '1920 × 1080', width: 1920, height: 1080, note: 'Full HD landscape' },
  { label: '2048 × 2048', width: 2048, height: 2048, note: 'Print square' },
  { label: '4096 × 4096', width: 4096, height: 4096, note: 'Ultra high-res' },
];

export const STUDIO_TEMPLATES: TemplateItem[] = [
  {
    id: 'tpl-hd-canvas',
    name: 'Widescreen Studio',
    category: 'Preset',
    width: 1920,
    height: 1080,
    backgroundType: 'white',
    backgroundColor: '#FFFFFF',
    description: 'Clean 16:9 illustration canvas ready for concept work or storyboards.',
  },
  {
    id: 'tpl-transparent-sprite',
    name: 'Transparent Cutout',
    category: 'Preset',
    width: 1024,
    height: 1024,
    backgroundType: 'transparent',
    backgroundColor: '#FFFFFF',
    description: 'Alpha-channel canvas ideal for stickers, icons, and layered PNG exports.',
  },
  {
    id: 'tpl-dark-concept',
    name: 'Dark Sketch Ground',
    category: 'Preset',
    width: 2048,
    height: 2048,
    backgroundType: 'dark',
    backgroundColor: '#14171D',
    description: 'Low-glare charcoal surface suited for neon, glow, and lighting studies.',
  },
  {
    id: 'tpl-animation-sheet',
    name: 'Animation Frameboard',
    category: 'Animation',
    width: 1280,
    height: 720,
    backgroundType: 'white',
    backgroundColor: '#FFFFFF',
    description: 'Lightweight 720p canvas optimized for smooth frame-by-frame playback.',
  },
  {
    id: 'tpl-portrait-study',
    name: 'Portrait Value Study',
    category: 'Study',
    width: 1080,
    height: 1440,
    backgroundType: 'dark',
    backgroundColor: '#1E2429',
    description: 'Start from an expressive rim-lit portrait reference layer for glazing practice.',
    previewImage: PORTRAIT_ART_URL,
  },
  {
    id: 'tpl-alpine-landscape',
    name: 'Alpine Dusk Study',
    category: 'Illustration',
    width: 1920,
    height: 1080,
    backgroundType: 'white',
    backgroundColor: '#F4F1EA',
    description: 'Gouache and watercolor valley scene ideal for atmospheric perspective practice.',
    previewImage: LANDSCAPE_ART_URL,
  },
  {
    id: 'tpl-botanical-ink',
    name: 'Botanical Ink & Wash',
    category: 'Illustration',
    width: 1440,
    height: 1440,
    backgroundType: 'white',
    backgroundColor: '#FAF8F4',
    description: 'Fine dip-pen botanical study on warm archival ground.',
    previewImage: BOTANICAL_ART_URL,
  },
  {
    id: 'tpl-architectural-concept',
    name: 'Pavilion Perspective',
    category: 'Study',
    width: 1920,
    height: 1080,
    backgroundType: 'dark',
    backgroundColor: '#161C24',
    description: 'Two-point perspective architectural concept with glowing dusk reflections.',
    previewImage: CONCEPT_ART_URL,
  },
];

export const SHOWCASE_GALLERY = [
  {
    id: 'gal-1',
    title: 'Cobalt & Sienna Impasto',
    medium: 'Oil Paint · Palette Knife',
    dimensions: '1920 × 1080',
    image: HERO_ART_URL,
  },
  {
    id: 'gal-2',
    title: 'Nocturne Musician',
    medium: 'Charcoal · Oil Glaze',
    dimensions: '1080 × 1440',
    image: PORTRAIT_ART_URL,
  },
  {
    id: 'gal-3',
    title: 'Golden Valley Reflection',
    medium: 'Watercolor · Gouache',
    dimensions: '1920 × 1080',
    image: LANDSCAPE_ART_URL,
  },
  {
    id: 'gal-4',
    title: 'Camellia & Eucalyptus',
    medium: 'Dip Pen · Watercolor Wash',
    dimensions: '1440 × 1440',
    image: BOTANICAL_ART_URL,
  },
  {
    id: 'gal-5',
    title: 'Fjord Glass Pavilion',
    medium: 'Ink Pen · Airbrush · Perspective',
    dimensions: '1920 × 1080',
    image: CONCEPT_ART_URL,
  },
];

export const DRAWING_TUTORIALS: TutorialItem[] = [
  {
    id: 'tut-layers',
    title: 'Clean Lineart with Clipping Masks',
    level: 'Beginner',
    duration: '4 min',
    summary: 'Separate sketches, ink, flat colors, and shadows without painting outside the lines.',
    recommendedBrush: 'G-Pen',
    steps: [
      'Create a bottom sketch layer using Pencil at 40% opacity.',
      'Add a new layer above for clean outlines using Ink Pen with Stabilization around 45%.',
      'Create a flat color layer beneath the ink layer and fill silhouettes with the Fill Bucket.',
      'Add a Shadow layer above your flat colors, enable Clipping Mask, set Blend Mode to Multiply, and paint cool shadows.',
    ],
  },
  {
    id: 'tut-watercolor',
    title: 'Layered Watercolor Washes',
    level: 'Intermediate',
    duration: '6 min',
    summary: 'Build translucent atmosphere and soft pigment edges using Multiply glazing.',
    recommendedBrush: 'Watercolor',
    steps: [
      'Choose a light warm paper background color and start with a large low-opacity Watercolor brush.',
      'Sweep broad horizontal strokes for the sky, allowing soft drying edges to overlap naturally.',
      'Add distant mountain layers on separate layers so you can adjust opacity for aerial perspective.',
      'Finish foreground foliage on a top layer with higher opacity Charcoal or Acrylic.',
    ],
  },
  {
    id: 'tut-perspective',
    title: 'Two-Point Architectural Perspective',
    level: 'Intermediate',
    duration: '5 min',
    summary: 'Lock structural lines to draggable vanishing points for convincing buildings and interiors.',
    recommendedBrush: 'Mechanical Pencil',
    steps: [
      'Open the Guides menu in the canvas toolbar and select Perspective → 2-Point.',
      'Drag the horizon line and left/right vanishing points directly on the viewport.',
      'Use the Line tool or Ruler guide with Mechanical Pencil to draw crisp receding edges.',
      'Add warm interior lighting on a Screen or Glow layer to create cinematic contrast.',
    ],
  },
  {
    id: 'tut-symmetry',
    title: 'Radial Mandala & Concept Symmetry',
    level: 'Beginner',
    duration: '3 min',
    summary: 'Mirror strokes across vertical, horizontal, quad, or radial axes for effortless balance.',
    recommendedBrush: 'Glow',
    steps: [
      'Set Symmetry mode in the top toolbar to Vertical (characters) or Radial (emblems/mandalas).',
      'Sketch major proportions lightly with Pencil before locking detail.',
      'Switch to Glow Brush or Neon Brush on a dark canvas to highlight geometric accents.',
    ],
  },
  {
    id: 'tut-animation',
    title: 'Frame-by-Frame Loops with Onion Skin',
    level: 'Advanced',
    duration: '7 min',
    summary: 'Bring drawings to life using the bottom timeline, onion skinning, and variable FPS.',
    recommendedBrush: 'Dip Pen',
    steps: [
      'Toggle the Timeline panel from the top studio toolbar.',
      'Draw your key pose on Frame 1, then click Add Frame (or Duplicate Frame for small edits).',
      'Enable Onion Skin so the previous frame appears faintly behind your active drawing.',
      'Press Play, adjust FPS between 6 and 16, and export individual PNG frames when finished.',
    ],
  },
];
