import {describe,it,expect} from 'vitest'
import {adjustGravity} from './gravity'
import {guideDetails,guideRefs} from './guideDetails'
import {defaults} from './math'
import {stages} from './content'
describe('gravity correction',()=>{
 it('dilutes concentrated wort',()=>{const r=adjustGravity(6,1.055,1.047)!;expect(r.delta).toBeCloseTo(1.0213,3);expect(r.extract).toBeCloseTo(330)})
 it('concentrates weak wort',()=>{expect(adjustGravity(6,1.040,1.047)!.delta).toBeCloseTo(-.8936,3)})
 it('does not change matching gravity',()=>{expect(adjustGravity(6,1.047,1.047)!.delta).toBeCloseTo(0)})
 it('rejects invalid readings',()=>{expect(adjustGravity(0,1.047,1.047)).toBeNull();expect(adjustGravity(6,1.047,1)).toBeNull();expect(adjustGravity(NaN,1.047,1.047)).toBeNull()})
})
describe('guide',()=>{it('covers every stage with controls and references',()=>{expect(guideDetails.length).toBe(stages(defaults).length);for(const d of guideDetails){expect(d.why.length).toBeGreaterThan(1);expect(d.checks.length).toBeGreaterThan(1);expect(d.fixes.length).toBeGreaterThan(1);expect(d.refs.every(i=>!!guideRefs[i])).toBe(true)}})})

import {supplementGravity,ppgToMetric} from './gravity'
describe('extract supplementation',()=>{
 it('computes the same extract deficit for sugar and DME',()=>{
  const sugar=supplementGravity(6,1.040,1.047,46)!
  const dme=supplementGravity(6,1.040,1.047,45)!
  expect(ppgToMetric(46)).toBeCloseTo(383.885,1)
  expect(sugar.deficit).toBeCloseTo(42)
  expect(sugar.grams).toBeCloseTo(109.4,1)
  expect(dme.grams).toBeCloseTo(111.8,1)
  expect(sugar.share).toBeCloseTo(14.89,1)
 })
 it('does not add extract for equal or higher SG',()=>{expect(supplementGravity(6,1.055,1.047,46)!.grams).toBe(0)})
 it('rejects invalid extract potential',()=>{expect(supplementGravity(6,1.040,1.047,0)).toBeNull()})
})
