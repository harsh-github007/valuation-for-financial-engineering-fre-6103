import unittest
import numpy as np
from server import DRAWS, evaluate
from cdo_valuation import BASE, checks, simulate, lintner


class TestDesk(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base=evaluate({})

    def test_reference(self):
        _,cf,c=simulate(BASE,DRAWS)
        checks(BASE,DRAWS,lintner(BASE,c,cf),cf)
        self.assertAlmostEqual(self.base['gain'],-2.36847883)
        self.assertAlmostEqual(self.base['P_M'],88.02721572)

    def test_boundary(self):
        first=next(row for row in self.base['scan'] if row['gain']>0)
        self.assertEqual(first['N_B'],67.25)
        before=evaluate({'size':67})
        after=evaluate({'size':67.25})
        self.assertLess(before['gain'],0)
        self.assertEqual((before['PD_B'],after['PD_B']),(.162,.313))
        tau,_,_=simulate(BASE,DRAWS)
        missed=lambda r:np.array(r['cases'])[:,4].astype(bool)
        np.testing.assert_array_equal(missed(after)&~missed(before),(tau<=5).sum(axis=1)==3)

    def test_constrained_optimum(self):
        rows=[r for r in self.base['scan'] if not r['PD_A'] and r['PD_B']<=.05]
        self.assertEqual(max(rows,key=lambda r:r['gain'])['N_B'],0)

    def test_conservation(self):
        for result in [self.base,evaluate({'pd':10,'lgd':85}),evaluate({'rho':60})]:
            for row in result['scan']:
                self.assertAlmostEqual(row['V_A']+row['V_B']+row['V_E'],result['P_M'])
            self.assertAlmostEqual(sum(result['risk_charge']),result['cost'])

    def test_invalid(self):
        for query in [{'size':-5},{'pd':0},{'rho':'nan'}]:
            with self.assertRaises(ValueError):
                evaluate(query)
