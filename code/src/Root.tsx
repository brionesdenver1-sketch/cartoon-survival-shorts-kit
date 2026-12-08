import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { LakeShort, LAKE_FRAMES } from "./videos/lake/Lake";
import { LakeFlow } from "./videos/lake/LakeFlow";
import { FloodShort, FLOOD_FRAMES } from "./videos/flood/Flood";
import { FireShort, FIRE_FRAMES } from "./videos/fire/Fire";
export const Root: React.FC = () => (<>
  <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="LakeShort" component={LakeShort} durationInFrames={LAKE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="LakeFlow" component={LakeFlow} durationInFrames={LAKE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="FloodShort" component={FloodShort} durationInFrames={FLOOD_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="FireShort" component={FireShort} durationInFrames={FIRE_FRAMES} fps={30} width={1080} height={1920} />
</>);
