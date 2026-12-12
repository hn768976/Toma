import React from 'react';
import {Composition, Still} from 'remotion';
import {COMP, PALETTES} from './config';
import {SpectrumScene} from './SpectrumScene';

// Version 1: matches the reference. Version 2: identical design and motion, different colour palette.
const V1: React.FC = () => <SpectrumScene palette={PALETTES.teal} />;
const V2: React.FC = () => <SpectrumScene palette={PALETTES.ember} />;

// LookDev stills: the same scene frozen at the three key moments (start, middle, peak), used to tune the look.
const moment = (frame: number, pal: 'teal' | 'ember'): React.FC => () => <SpectrumScene palette={PALETTES[pal]} frameOffset={frame} />;
export const LOOKDEV_FRAMES = {start: 30, middle: 150, peak: 315} as const;

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="V1-spectrum-dots" component={V1} {...COMP} />
		<Composition id="V2-spectrum-dots" component={V2} {...COMP} />
		<Still id="LookDev-start" component={moment(LOOKDEV_FRAMES.start, 'teal')} width={COMP.width} height={COMP.height} />
		<Still id="LookDev-middle" component={moment(LOOKDEV_FRAMES.middle, 'teal')} width={COMP.width} height={COMP.height} />
		<Still id="LookDev-peak" component={moment(LOOKDEV_FRAMES.peak, 'teal')} width={COMP.width} height={COMP.height} />
	</>
);
