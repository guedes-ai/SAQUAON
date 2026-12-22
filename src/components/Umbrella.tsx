import React, { useMemo } from 'react';
import { beachThing, emptySpot, flag, looseThing, umbrella, type BeachThing } from '../lib/umbrella';

interface UmbrellaProps {
  color?: string;
  turn?: number;
  thing?: BeachThing;
  className?: string;
  delay?: number;
}

export const Umbrella: React.FC<UmbrellaProps> = ({ color, turn, thing, className = '', delay }) => {
  const drawing = useMemo(
    () => (thing ? beachThing(thing) : '') + (color ? umbrella({ color, turn }) : emptySpot()),
    [color, turn, thing]
  );
  return (
    <svg
      className={`guarda-sol ${className}`}
      viewBox={thing ? '-128 -112 256 244' : '-106 -106 212 212'}
      style={delay ? ({ '--espera': `${delay}s` } as React.CSSProperties) : undefined}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: drawing }}
    />
  );
};

interface BeachThingProps {
  thing: BeachThing;
  rotation?: number;
  className?: string;
}

export const BeachThingDrawing: React.FC<BeachThingProps> = ({ thing, rotation = 0, className = '' }) => {
  const half = thing === 'prancha' ? 112 : thing === 'canga' ? 64 : 46;
  return (
    <svg
      className={`guarda-sol ${className}`}
      viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: useMemo(() => looseThing(thing, rotation), [thing, rotation]) }}
    />
  );
};

export const Flag: React.FC<{ color: string; className?: string }> = ({ color, className = '' }) => (
  <svg
    className={`guarda-sol ${className}`}
    viewBox="-14 -104 140 210"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: useMemo(() => flag(color), [color]) }}
  />
);
