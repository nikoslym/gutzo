"use client";

import { NumericalGame } from "@/components/games/numerical";
import { PercentageGame } from "@/components/games/percentage";
import { PredictGame } from "@/components/games/predict";
import { QuantityGame } from "@/components/games/quantity";
import { SizeGame } from "@/components/games/size";
import { SpatialGame } from "@/components/games/spatial";
import { TimeGame } from "@/components/games/time";
import type { GameProps } from "@/components/games/types";
import { VisualMemoryGame } from "@/components/games/visual-memory";
import { WhichSideGame } from "@/components/games/which-side";

export function GameBoard(props: GameProps) {
  switch (props.challenge.type) {
    case "numerical":
      return <NumericalGame {...props} />;
    case "percentage":
      return <PercentageGame {...props} />;
    case "quantity":
      return <QuantityGame {...props} />;
    case "which_side":
      return <WhichSideGame {...props} />;
    case "visual_memory":
      return <VisualMemoryGame {...props} />;
    case "time":
      return <TimeGame {...props} />;
    case "spatial":
      return <SpatialGame {...props} />;
    case "predict":
      return <PredictGame {...props} />;
    case "size":
      return <SizeGame {...props} />;
    default: {
      const unreachable: never = props.challenge.type;
      return unreachable;
    }
  }
}
