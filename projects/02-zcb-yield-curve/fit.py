"""Optional independent multistart NSS refit from workbook cash flows."""
import json
import numpy as np
from scipy.optimize import least_squares
from extract import ROOT, sheet, zipfile

with zipfile.ZipFile(ROOT/'MiniProject2 ZCB Hr2917.xlsx') as book:
    payments = [r for r in sheet(book,3) if 'A' in r]
    times = {r['A']:r['B'] for r in sheet(book,4) if 'A' in r}
    target = np.array([r['J'] for r in sheet(book,2) if 'J' in r])
dates=sorted(times)
idx={d:i for i,d in enumerate(dates)}
t=np.array([times[d] for d in dates])
matrix=np.zeros((len(target),len(t)))
for r in payments:
    matrix[int(r['A'])-2,idx[r['B']]]+=r['C']

def residual(p):
    level,slope,bend,hump,a,b=p
    x,y=t/a,t/b
    u,v=-np.expm1(-x)/x,-np.expm1(-y)/y
    rate=level+slope*u+bend*(u-np.exp(-x))+hump*(v-np.exp(-y))
    return matrix@np.exp(-rate*t)-target

fits=[least_squares(residual,[.05,-.012,.01,.02,a,b],max_nfev=2000,
                    bounds=([-1]*4+[.05,.05],[1]*4+[50,50]),x_scale='jac')
      for a,b in [(1,5),(2,12),(3,20),(6,25),(10,3)]]
best=min((f for f in fits if f.success),key=lambda f:f.cost)
out=dict(params=best.x.tolist(),rmse=float(np.mean(best.fun**2)**.5))
print(json.dumps(out))
(ROOT/'refit.json').write_text(json.dumps(out,indent=2)+'\n')
