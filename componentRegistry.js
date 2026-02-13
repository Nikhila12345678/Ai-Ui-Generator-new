const COMPONENT_REGISTRY = {
  Button: {
    name: 'Button',
    props: ['label', 'onClick', 'variant', 'disabled'],
    description: 'Interactive button. Props: label (text), onClick (handler), variant (primary|secondary), disabled (boolean)',
  },
  Card: {
    name: 'Card',
    props: ['children', 'title', 'padding'],
    description: 'Container for grouping content. Props: children (ReactNode), title (string), padding (small|medium|large)',
  },
  Input: {
    name: 'Input',
    props: ['placeholder', 'value', 'onChange', 'type', 'label'],
    description: 'Text input field. Props: placeholder, value, onChange, type (text|email|password), label',
  },
  Modal: {
    name: 'Modal',
    props: ['title', 'children', 'onClose', 'isOpen'],
    description: 'Overlay dialog. Props: title, children, onClose (handler), isOpen (boolean)',
  },
};

function isValidComponent(componentName) {
  return componentName in COMPONENT_REGISTRY;
}

function getComponentSchema() {
  return Object.entries(COMPONENT_REGISTRY)
    .map(([name, def]) => `${name}: ${def.description}`)
    .join('\n');
}

function validateComponents(components) {
  const invalid = components.filter(c => !isValidComponent(c));
  if (invalid.length > 0) {
    throw new Error(`Invalid components: ${invalid.join(', ')}`);
  }
  return true;
}

module.exports = {
  COMPONENT_REGISTRY,
  isValidComponent,
  getComponentSchema,
  validateComponents,
};