import sys,json,io
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import qwen
class Fake:
    def open(self,req,timeout):
        body=json.loads(req.data)
        assert req.full_url=='http://127.0.0.1:11434/api/chat'
        assert body['model'] in qwen.MODELS and body['stream'] is False and body['think'] is False
        assert body['format']['required']==['order','reason']
        return io.BytesIO(json.dumps({'message':{'content':'{"order":"AGFEBCDH","reason":"Test"}'}}).encode())
for model in qwen.MODELS:
    assert json.loads(qwen.query(model,'test',Fake()))['order']=='AGFEBCDH'
for args in [('other','test'),(qwen.MODELS[0],'a'*5001)]:
    try:qwen.query(*args,Fake())
    except ValueError:pass
    else:raise AssertionError
print('PASS: mocked Ollama requests, both model options, response parsing, input checks.')
