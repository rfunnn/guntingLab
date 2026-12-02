import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Path, Ellipse, G } from 'react-native-svg';

export interface FaceBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Props {
  size: number;        // square container size in px
  faceBounds: FaceBounds;
  styleId: string;
  color: string;
}

// Approximate an ellipse with 4 cubic bezier curves.
function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  const k = 0.5523;
  return [
    `M ${cx - rx} ${cy}`,
    `C ${cx - rx} ${cy - k * ry}  ${cx - k * rx} ${cy - ry}  ${cx} ${cy - ry}`,
    `C ${cx + k * rx} ${cy - ry}  ${cx + rx} ${cy - k * ry}  ${cx + rx} ${cy}`,
    `C ${cx + rx} ${cy + k * ry}  ${cx + k * rx} ${cy + ry}  ${cx} ${cy + ry}`,
    `C ${cx - k * rx} ${cy + ry}  ${cx - rx} ${cy + k * ry}  ${cx - rx} ${cy}`,
    'Z',
  ].join(' ');
}

function HairShape({
  styleId, fx, fy, fw, fh, color,
}: {
  styleId: string; fx: number; fy: number; fw: number; fh: number; color: string;
}) {
  const cx = fx + fw / 2;

  switch (styleId) {
    // ── Buzz Cut ── thin dark cap sitting right on top of the head
    case 'buzz_cut':
      return (
        <Path
          fill={color}
          d={ellipsePath(cx, fy - fh * 0.07, fw * 0.52, fh * 0.16)}
        />
      );

    // ── Crew Cut ── classic short dome
    case 'crew_cut':
      return (
        <Path
          fill={color}
          d={`
            M ${cx - fw * 0.52} ${fy + fh * 0.05}
            C ${cx - fw * 0.58} ${fy - fh * 0.1}
              ${cx - fw * 0.3}  ${fy - fh * 0.52}
              ${cx}             ${fy - fh * 0.5}
            C ${cx + fw * 0.3}  ${fy - fh * 0.52}
              ${cx + fw * 0.58} ${fy - fh * 0.1}
              ${cx + fw * 0.52} ${fy + fh * 0.05}
            Z
          `}
        />
      );

    // ── Short Taper ── taller dome with tapered sides
    case 'short_taper':
      return (
        <Path
          fill={color}
          d={`
            M ${cx - fw * 0.54} ${fy + fh * 0.08}
            C ${cx - fw * 0.64} ${fy - fh * 0.14}
              ${cx - fw * 0.32} ${fy - fh * 0.64}
              ${cx}             ${fy - fh * 0.62}
            C ${cx + fw * 0.32} ${fy - fh * 0.64}
              ${cx + fw * 0.64} ${fy - fh * 0.14}
              ${cx + fw * 0.54} ${fy + fh * 0.08}
            Z
          `}
        />
      );

    // ── Pompadour ── tall, swept up from forehead
    case 'pompadour':
      return (
        <Path
          fill={color}
          d={`
            M ${cx - fw * 0.44} ${fy + fh * 0.05}
            C ${cx - fw * 0.54} ${fy - fh * 0.28}
              ${cx - fw * 0.1}  ${fy - fh * 0.92}
              ${cx + fw * 0.12} ${fy - fh * 0.88}
            C ${cx + fw * 0.48} ${fy - fh * 0.76}
              ${cx + fw * 0.62} ${fy - fh * 0.26}
              ${cx + fw * 0.52} ${fy + fh * 0.05}
            Z
          `}
        />
      );

    // ── Undercut ── wide tall top section
    case 'undercut':
      return (
        <Path
          fill={color}
          d={`
            M ${cx - fw * 0.52} ${fy + fh * 0.05}
            C ${cx - fw * 0.64} ${fy - fh * 0.3}
              ${cx - fw * 0.3}  ${fy - fh * 0.74}
              ${cx}             ${fy - fh * 0.72}
            C ${cx + fw * 0.3}  ${fy - fh * 0.74}
              ${cx + fw * 0.64} ${fy - fh * 0.3}
              ${cx + fw * 0.52} ${fy + fh * 0.05}
            Z
          `}
        />
      );

    // ── Slick Back ── wide flat ellipse swept slightly back
    case 'slick_back':
      return (
        <Path
          fill={color}
          d={ellipsePath(cx + fw * 0.05, fy - fh * 0.18, fw * 0.58, fh * 0.28)}
        />
      );

    // ── Wavy Medium ── longer hair that flows to ear level with wavy bottom
    case 'wavy_medium':
      return (
        <Path
          fill={color}
          d={`
            M ${cx - fw * 0.65} ${fy + fh * 0.5}
            C ${cx - fw * 0.75} ${fy + fh * 0.1}
              ${cx - fw * 0.64} ${fy - fh * 0.52}
              ${cx}             ${fy - fh * 0.66}
            C ${cx + fw * 0.64} ${fy - fh * 0.52}
              ${cx + fw * 0.75} ${fy + fh * 0.1}
              ${cx + fw * 0.65} ${fy + fh * 0.5}
            C ${cx + fw * 0.32} ${fy + fh * 0.4}
              ${cx + fw * 0.12} ${fy + fh * 0.6}
              ${cx}             ${fy + fh * 0.55}
            C ${cx - fw * 0.12} ${fy + fh * 0.6}
              ${cx - fw * 0.32} ${fy + fh * 0.4}
              ${cx - fw * 0.65} ${fy + fh * 0.5}
            Z
          `}
        />
      );

    // ── Curly Natural ── large puffy shape with side volume
    case 'curly':
      return (
        <G>
          <Path
            fill={color}
            d={ellipsePath(cx, fy - fh * 0.3, fw * 0.7, fh * 0.72)}
          />
          <Path
            fill={color}
            d={ellipsePath(cx - fw * 0.52, fy + fh * 0.1, fw * 0.28, fh * 0.28)}
          />
          <Path
            fill={color}
            d={ellipsePath(cx + fw * 0.52, fy + fh * 0.1, fw * 0.28, fh * 0.28)}
          />
        </G>
      );

    default:
      return (
        <Path
          fill={color}
          d={ellipsePath(cx, fy - fh * 0.1, fw * 0.52, fh * 0.2)}
        />
      );
  }
}

export default function HairOverlay({ size, faceBounds, styleId, color }: Props) {
  const { x, y, width, height } = faceBounds;

  return (
    <Svg
      width={size}
      height={size}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    >
      <HairShape
        styleId={styleId}
        fx={x}
        fy={y}
        fw={width}
        fh={height}
        color={color}
      />
    </Svg>
  );
}
