import {describe,it,expect} from 'vitest'
import {defaults,plan,og,abv,sugar,corrected,efficiency} from './math'
describe('Cálculos cerveceros',()=>{
 it('balance y receta base',()=>{const p=plan(defaults);expect(p.water).toBeCloseTo(8.505,2);expect(p.grain).toBeCloseTo(1.306,2);expect(p.post).toBe(6);expect(p.ferment).toBe(5.7);expect(p.ibu).toBeGreaterThan(15);expect(p.ibu).toBeLessThan(25)})
 it('OG y eficiencia inversos',()=>{expect(og(1.3,300,72,6)).toBeCloseTo(1.0468,5);expect(efficiency(1.0468,6,1.3,300)).toBeCloseTo(72,5)})
 it('alcohol y priming',()=>{expect(abv(1.047,1.010)).toBeCloseTo(4.85625,5);expect(sugar(5,2.4,20)).toBeGreaterThan(28);expect(sugar(5,2.4,20)).toBeLessThan(31)})
 it('hidrómetro a calibración',()=>expect(corrected(1.047,20,20)).toBeCloseTo(1.047,7))
 it('escalado conserva objetivo, no escala evaporación',()=>{const p=plan({...defaults,litres:10});expect(p.pre-p.post).toBeCloseTo(1.5);expect(p.grain).toBeGreaterThan(2)})
})
