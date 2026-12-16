// The product's own outline icons, as drawn in the approved mockups. Always decoration: the words beside them say what they mean.

const PATHS = {
  quote: "M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6",
  layers: "m12 3 9 5-9 5-9-5z M3 13l9 5 9-5",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z",
  file: "M7 3h7l5 5v13H7z M14 3v5h5M10 13h6M10 17h4",
  minus: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M8 12h8",
  download: "M12 4v11M7 10l5 5 5-5M4 20h16",
  menu: "M4 7h16M4 12h16M4 17h16",
  plus: "M12 5v14M5 12h14",
  arrow: "M5 12h14M13 6l6 6-6 6",
  shield: "M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z",
  bars: "M5 20v-8M12 20V4M19 20v-5",
  pencil: "M4 20l1-4L16 5l3 3L8 19z M14 7l3 3",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="k-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
