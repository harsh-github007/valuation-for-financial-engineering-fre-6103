"""Read cached workbook cells without modifying the source file."""
from datetime import date, timedelta
import json
from pathlib import Path
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parent
def sheet(book, number):
    tree = ET.fromstring(book.read(f'xl/worksheets/sheet{number}.xml'))
    for row in tree.findall('.//{*}row'):
        yield {c.get('r').rstrip('0123456789'): float(c.findtext('{*}v'))
               for c in row.findall('{*}c') if c.get('t','n') == 'n' and c.findtext('{*}v')}

def iso(serial):
    return (date(1899,12,30)+timedelta(days=serial)).isoformat()

def extract():
    with zipfile.ZipFile(ROOT/'MiniProject2 ZCB Hr2917.xlsx') as book:
        obs = list(sheet(book,2))[1:]
        diagnostics = list(sheet(book,7))
        flows = list(sheet(book,3))[1:]
    quotes = [[iso(o['A']), *[o[k] for k in 'BCDEIL']] for o in obs if 'A' in o]
    return dict(settlement=iso(obs[0]['R']), params=[o['B'] for o in diagnostics if 'B' in o][:6],
                quotes=quotes, flowCount=sum('A' in x for x in flows),
                dates=len({x['B'] for x in flows if 'B' in x}))

if __name__ == '__main__':
    data=extract()
    print(data['settlement'],len(data['quotes']),data['flowCount'],data['dates'],data['params'])
    (ROOT/'quotes.json').write_text(json.dumps(data,indent=1)+'\n')
