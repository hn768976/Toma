import React from 'react';
import {Composition, Still} from 'remotion';
import {CAMERA, COMP} from './config';
import {StormScene} from './StormScene';

// Version 1: matches the reference. Version 2: identical clouds, light and rain, camera rolled (a tilted "dutch" angle).
const V1: React.FC = () => <StormScene rollDeg={CAMERA.v1RollDeg} />;
const V2: React.FC = () => <StormScene rollDeg={CAMERA.v2RollDeg} />;

// LookDev stills: the same scene at three key moments (start = lightning, middle = darkest, end = bright right-hand cloud bank).
export const LOOKDEV_FRAMES = {start: 15, middle: 450, peak: 870} as const;
const moment = (frame: number): React.FC => () => <StormScene rollDeg={CAMERA.v1RollDeg} frameOffset={frame} />;

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="V1-storm-rain" component={V1} {...COMP} />
		<Composition id="V2-storm-rain" component={V2} {...COMP} />
		<Still id="LookDev-start" component={moment(LOOKDEV_FRAMES.start)} width={COMP.width} height={COMP.height} />
		<Still id="LookDev-middle" component={moment(LOOKDEV_FRAMES.middle)} width={COMP.width} height={COMP.height} />
		<Still id="LookDev-peak" component={moment(LOOKDEV_FRAMES.peak)} width={COMP.width} height={COMP.height} />
	</>
);
