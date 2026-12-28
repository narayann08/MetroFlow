/**
 * train-picture.tsx: a train of three cars from the side, white with the stripe of its line
 * (--board), on its way to the right. As on the map, the middle one has the colour of where it goes.
 */

/** Where the cars start, in the picture's own units. The third has the nose. */
const CARS = [0, 45, 90]
const WINDOWS = [5, 19, 33]

export function TrainPicture({ to, className, style }: { to: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 134 28" className={className} style={style} aria-hidden>
      <path d="M43 9h4v12h-4zM88 9h4v12h-4z" fill="#0f2f38" />
      {CARS.map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d={x === 90 ? "M2 2h28c7 0 12 7 14 15v5q0 2-2 2H2q-2 0-2-2V4q0-2 2-2" : "M2 2h39q2 0 2 2v18q0 2-2 2H2q-2 0-2-2V4q0-2 2-2"} fill="#ffffff" />
          <path d={x === 90 ? "M0 17.5h44v3H0z" : "M0 17.5h43v3H0z"} fill={x === CARS[1] ? to : "var(--board)"} />
          {WINDOWS.map((left) => (
            <path key={left} d={x === 90 && left === 33 ? "M31 6c4 1 7 4 8.500 9H31z" : `M${left - 2} 6h10v8h-10z`} fill="#0f2f38" />
          ))}
          <path d="M6 24h8v3H6zM29 24h8v3h-8z" fill="#0f2f38" />
        </g>
      ))}
    </svg>
  )
}
