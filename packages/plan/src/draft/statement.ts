import type { PlanDirection } from '../results/plan'
import {
  directionsOf,
  featureDirection,
  isTagFeature,
  sameDirection,
  type DraftSetup,
} from './constraints'

/*
  What the draft tells Toolpath on Apply where the part's analysis numbers no regions: the request's
  `setupPlan`.
*/

/**
 * The plan as Toolpath's `setupPlan` takes it: setups in order, each one direction and its
 * assignments.
 */
export interface Statement {
  setups: Array<{ orientations: Array<{ direction: PlanDirection; features: Array<string> }> }>
}

/**
 * What the draft tells Toolpath: each setup, in draft order, as a 3-axis setup of the statement for
 * each direction it states features from (`directionsOf`: its own first, then a 3+2 setup's other
 * frames), each with its tags from there — a floor Toolpath appends to. A `setupPlan` states one
 * direction a setup and no tilt, so a 3+2 setup's frames are stated as setups of their own, as they
 * were before setups tilted. A 3 axis setup is one setup of the statement, so where every setup is,
 * setup `i` of the statement is the draft's setup `i`. Null with no setups: Toolpath plans the part
 * itself.
 */
export const statementOf = (setups: ReadonlyArray<DraftSetup>): Statement | null =>
  setups.length === 0
    ? null
    : {
        setups: setups.flatMap((setup) =>
          directionsOf(setup).map((direction) => ({
            orientations: [
              {
                direction,
                features: setup.features.flatMap((feature) =>
                  isTagFeature(feature) &&
                  sameDirection(featureDirection(setup, feature), direction)
                    ? [feature.tag]
                    : [],
                ),
              },
            ],
          })),
        ),
      }
