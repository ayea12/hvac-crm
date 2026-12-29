// Small line icons drawn as SVG, so we need no icon library.
const paths = {
  dashboard: "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z",
  customers: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c1.8.8 3 2.6 3 5.2",
  contracts: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  schedule: "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5",
  renewals: "M20 12a8 8 0 0 1-13.7 5.6M4 12A8 8 0 0 1 17.7 6.4M18 3v4h-4M6 21v-4h4",
  team: "M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6zM9 12l2 2 4-4",
  "my-visits": "M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  signout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
  alert: "M12 4l9 16H3zM12 10v4M12 17.5v.1",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  missed: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6",
  money: "M12 3v18M16.5 7.5C15.5 6 14 5.5 12 5.5c-2.5 0-4 1.2-4 3s1.500 2.800 4 3.3 4 1.5 4 3.4-1.5 3.3-4 3.3c-2.2 0-3.8-.8-4.6-2.3",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  plus: "M12 5v14M5 12h14",
  edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
  down: "M6 9l6 6 6-6",
  back: "M15 5l-7 7 7 7",
  check: "M5 12l5 5 9-10",
  phone: "M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  equipment: "M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.500-5.500a4 4 0 0 0 5-5l-3 3-3-3z",
  // The brand mark: a fan, for heating and cooling.
  logo: "M12 12c0-4 1-8 4-8s3 5-4 8zM12 12c4 0 8 1 8 4s-5 3-8-4zM12 12c0 4-1 8-4 8s-3-5 4-8zM12 12c-4 0-8-1-8-4s5-3 8 4z",
};

export type IconName = keyof typeof paths;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d={paths[name]} />
    </svg>
  );
}
