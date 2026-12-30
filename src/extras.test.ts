import {describe,it,expect} from 'vitest'
import {defaultCost,cost,validCost,validTools} from './costs'
import {defaults} from './math'
import {emptyEvaluation,validEvaluation} from './diagnosis'
describe('Costos y evaluación',()=>{
 it('amortización individual y costo por litro',()=>{const c=defaultCost(defaults);c.tools=[{id:'1',name:'Olla',price:60000,life:30},{id:'2',name:'Tapador',price:12000,life:60}];c.materials=[{id:'m',name:'Malta',unit:'kg',quantity:1.3,pack:1,price:5000}];c.extras=500;c.volume=5;expect(cost(c)).toMatchObject({amort:2200,materials:6500,total:9200,perL:1840,perHalf:920});expect(validCost(c)).toBe(true)})
 it('rechaza vida útil inválida y volumen cero',()=>{expect(validTools([{id:'1',name:'Olla',price:10,life:0}])).toBe(false);expect(validCost({...defaultCost(defaults),volume:0})).toBe(false)})
 it('valida evaluación',()=>{expect(validEvaluation(emptyEvaluation)).toBe(true);expect(validEvaluation({...emptyEvaluation,foam:9})).toBe(false)})
})
