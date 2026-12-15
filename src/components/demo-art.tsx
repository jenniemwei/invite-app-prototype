import Image from "next/image";
import type { ReactNode } from "react";
const sizes: Record<string, [number, number]> = {
  "213a5": [14.3334, 93.8596],
  "8453f": [156.133, 5.23239],
  c1f9c: [52.6936, 62.2985],
  "0bc10": [73.2094, 51.3195],
  a147e: [97.8797, 82.5028],
  f56b7: [308.465, 114.284],
  b3d93: [69.7661, 47.3099],
  "6ee49": [305.168, 196.239],
  "04134": [25.5688, 43.8331],
  fda4d: [56.986, 78.0158],
  "28877": [27.4249, 26.0535],
  "8af41": [3.0, 110.0],
  "2b0f9": [4.702, 91.1171],
  "74a4a": [7.51919, 125.188],
  "4a751": [7.00022, 108.0],
  edf9c: [9.97336, 79.9383],
  "469b1": [4.7995, 120.243],
  cf109: [123.858, 86.939],
  bc910: [130.249, 21.1767],
  "7f33c": [29.2977, 9.28127],
  "53e3e": [197.605, 138.447],
  "2e3cf": [161.0, 86.0],
  c5119: [148.038, 318.426],
  "4b0db": [45.0, 84.0003],
  ffcf1: [197.605, 138.449],
  "5c3f1": [8.31093, 33.4985],
  fcc35: [121.0, 3.0],
  b4aed: [148.038, 318.426],
  "21af2": [4.22899, 8.42624],
  "098f5": [161.347, 111.647],
  "52743": [306.956, 123.701],
  "5f735": [59.6287, 63.4195],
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
export function DemoEnvelope({
  address = "For Sam",
  opening = false,
  children,
  cover,
}: {
  address?: string;
  opening?: boolean;
  children?: ReactNode;
  cover?: ReactNode;
}) {
  return (
    <span className="ps-envelope" data-opening={opening} aria-hidden="true">
      <span className="ps-envelope-back">
        <Art name="6ee49" x={0.832} y={0} />
      </span>
      {children && <div className="ps-envelope-letter">{children}</div>}
      <span className="ps-envelope-front">
        <Art name="ffcf1" x={-30.1} y={28.9} transform="rotate(-90deg)" />
        <Art
          name="53e3e"
          x={138.5}
          y={28.9}
          transform="rotate(90deg) scaleX(-1)"
        />
        <Art name="f56b7" x={-1.23} y={82.67} transform="rotate(180deg)" />
        <span className="ps-envelope-top">
          <Art name="52743" x={-0.48} y={-0.48} transform="scaleX(-1)" />
        </span>
        <span className="ps-address">{address}</span>
        {cover}
      </span>
    </span>
  );
}
export function DemoSketch({ kind }: { kind: "open" | "send" | "app" }) {
  if (kind === "app")
    return (
      <span className="ps-sketch ps-mark" aria-hidden="true">
        <Art name="2b0f9" x={17.34} y={85.65} />
        <Art name="5f735" x={0} y={78} />
        <Art name="4b0db" x={62.55} y={122.31} />
      </span>
    );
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
