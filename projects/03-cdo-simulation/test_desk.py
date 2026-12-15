import unittest
import numpy as np
from server import BASE, DRAWS, parameters, simulate
from cdo_simulation import checks, run


class DeskTests(unittest.TestCase):
    def test_original_checks(self):
        checks(BASE,DRAWS,run(BASE,DRAWS,keep_paths=True)['_paths'])

    def test_case_121(self):
        result=simulate(BASE)
        self.assertEqual(result['cases'][120],[2,115.03,22,12,81.03])
        self.assertEqual(result['counts'][0],253)
        self.assertAlmostEqual(result['E_defaults'],1.853)
        self.assertEqual(result['B']['P_shortfall'],0)

    def test_note_shortfalls(self):
        self.assertAlmostEqual(simulate(parameters({'recovery':'par'}))['B']['P_shortfall'],.005)
        level=simulate(parameters({'amort':'level'}))
        self.assertEqual(level['B']['P_shortfall'],1)
        self.assertAlmostEqual(level['A']['P_shortfall'],.036)

    def test_zero_defaults(self):
        result=simulate(parameters({'pd':0}))
        self.assertEqual(result['counts'][0],1000)
        self.assertEqual(result['cases'][0],[0,130,22,12,96])

    def test_waterfall_reconciliation(self):
        for q in [{},{'pd':12,'lgd':85,'rho':60},{'amort':'level'},{'recovery':'par'}]:
            r=simulate(parameters(q))
            c=np.array(r['cash'])
            a=np.minimum(c,r['due'][0])
            b=np.minimum(c-a,r['due'][1])
            actual=np.array([c,a,b,c-a-b]).sum(axis=2).T
            np.testing.assert_allclose(actual,np.array(r['cases'])[:,1:],atol=1e-8)

    def test_invalid_configuration(self):
        for q in [{'a':95},{'rho':100},{'pd':-1},{'lgd':'nan'},{'amort':'other'}]:
            with self.assertRaises(ValueError):
                parameters(q)
