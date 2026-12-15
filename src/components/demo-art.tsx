import Image from "next/image";
const sizes: Record<string, [number, number]> = {
  "8453f": [156.133, 5.23239],
  "0bc10": [73.2094, 51.3195],
  a147e: [97.8797, 82.5028],
  b3d93: [69.7661, 47.3099],
  fda4d: [56.986, 78.0158],
  "8af41": [3.0, 110.0],
  "74a4a": [7.51919, 125.188],
  "4a751": [7.00022, 108.0],
  "469b1": [4.7995, 120.243],
  "2e3cf": [161.0, 86.0],
  fcc35: [121.0, 3.0],
  "098f5": [161.347, 111.647],
};
export function Art({
  name,
  x,
  y,
  transform,
}: {
  name: string;
  x: number;
  y: number;
  transform?: string;
}) {
  const [width, height] = sizes[name];
  return (
    <Image
      src={`/demo-art/${name}.svg`}
      width={width}
      height={height}
      alt=""
      draggable={false}
      unoptimized
      loading="eager"
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform,
        maxWidth: "none",
        width: "auto",
        height: "auto",
      }}
    />
  );
}
export function DemoSketch({ kind }: { kind: "open" | "send" }) {
  const open = kind === "open",
    base = open ? 0 : 19.92;
  return (
    <span className="ps-sketch" aria-hidden="true">
      {open && (
        <>
          <Art name="4a751" x={29.41} y={23.06} />
          <Art name="fcc35" x={24.41} y={25.06} />
          <Art name="8af41" x={138.41} y={23.06} />
          <Art name="b3d93" x={0} y={103.01} />
        </>
      )}
      <Art name="fda4d" x={15.83} y={146.15 - base} />
      <Art name="a147e" x={71.96} y={145.17 - base} />
      <Art name="0bc10" x={100.15} y={101.84 - base} />
      <Art name="469b1" x={9.49} y={104.61 - base} />
      <Art name="8453f" x={12.29} y={219.62 - base} />
      <Art name="74a4a" x={166.35} y={101.55 - base} />
      {open ? (
        <Art name="098f5" x={9.66} y={-1} />
      ) : (
        <Art
          name="2e3cf"
          x={9.47}
          y={79.06}
          transform="rotate(.74deg) scaleY(-1)"
        />
      )}
    </span>
  );
}
