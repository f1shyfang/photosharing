# Design system

## Direction

An airy editorial gallery for a creator sorting through a recent shoot in a bright
studio. The interface uses a restrained, pure-white surface so the media owns the
attention; an amber action color gives selection and delivery moments a warm, human
signal without turning the product into a lifestyle brand.

## Foundations

```css
:root {
  --bg: oklch(1 0 0);
  --surface: oklch(0.975 0.003 80);
  --surface-strong: oklch(0.942 0.007 80);
  --ink: oklch(0.22 0.018 65);
  --muted: oklch(0.48 0.018 65);
  --line: oklch(0.88 0.012 75);
  --primary: oklch(0.59 0.15 77);
  --primary-strong: oklch(0.49 0.14 72);
  --accent: oklch(0.32 0.08 155);
  --success: oklch(0.51 0.13 150);
  --warning: oklch(0.66 0.15 82);
  --danger: oklch(0.55 0.18 28);
}
```

Use the system sans stack: `Inter, ui-sans-serif, system-ui, sans-serif`. Type is
compact and task-oriented: 12–14px metadata, 14–16px actions and body copy, 20–28px
section headings. Cards use a 12px radius; pills are reserved for compact status and
filters. Shadows are not decorative—separate floating selection/share controls from
the gallery with borders and subtle elevation only.

## Layout and behaviour

- A 68px top bar holds navigation, search, and upload.
- The main gallery is a responsive image grid. A chosen image gets a clear amber
  outline and checkmark; inactive media remains visually quiet.
- The selected asset inspector occupies a right rail on wide screens and becomes an
  inline sheet on narrow screens.
- Editing and sharing are progressive side panels, never a maze of modal dialogs.
- State changes use a 180ms ease-out transition; reduced-motion users receive an
  immediate state change.

## Components

- **Buttons:** one solid amber primary action, soft neutral secondary action, and
  text-only tertiary action.
- **Status:** compact label plus a dot; never color alone.
- **Gallery tile:** image-first, metadata on hover/focus, durable selection state.
- **Panels:** flat surface, a single divider, clear action footer; no nested cards.
