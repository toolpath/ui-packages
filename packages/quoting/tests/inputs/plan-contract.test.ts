/**
 * The tool crib against the setup `@toolpath/plan` states: a part's crib is one a setup can state.
 * Checked by the type checker (`check-types`).
 */

import type { DraftSetup, CribLibrary } from '@toolpath/plan'
import { describe, expectTypeOf, it } from 'vitest'
import type { ToolCrib, ToolCribEntry } from '../../src/inputs/tool-crib'

describe('the tool crib and a setup', () => {
  it('states a part’s crib as a setup’s, both ways', () => {
    expectTypeOf<ToolCribEntry>().toEqualTypeOf<CribLibrary>()
    expectTypeOf<ToolCrib>().toExtend<DraftSetup['toolCrib']>()
  })
})
