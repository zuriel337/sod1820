import json,html
o=json.load(open('../uc/out.json')); cr=json.load(open('../uc/cr.json'))
DATA=o['DATA']
X={}
X['meth']=o['METHOD_INFO']; X['cat']=o['CAT']; X['mcat']=o['METHOD_CAT']; X['mord']=o['METHOD_ORDER']; X['catord']=o['CAT_ORDER']
X['bridges']=o['BRIDGES']; X['gate']=o['GATE']; X['tiers']=o['TIERS']; X['rules']=o['TIER_RULES']
X['wfam']=o['WFAM']; X['w2f']=o['W2F']; X['anchorFacts']=DATA['anchorFacts']; X['stats']=o['STATS']
X['sharedTopics']=DATA.get('sharedTopics')
X['topics']={k:v.get('topics',[]) for k,v in DATA['numbers'].items()}
X['vrefs']=o['VREFS']
X['cph']={'תדר המשיח האחרון':cr['ph']['p1237'],'התגלות השם המפורש':cr['ph']['p1820'],'אור הזהר':cr['ph']['p424'],'מלך ישראל':cr['ph']['p631']}
X['crows']={k:{'rows':v['rows'],'vals':v['vals'],'tried':v['tried'],'lead':v['lead'],'rank':v['rank'],'tier':v['tier'],'fin':v['fin'],'pool':v['pool']} for k,v in cr['num'].items()}
S='https://sod1820.co.il'
X['media']={
 '1820':{'els':[
   {'t':'משיח טבת עשירי','skip':1820,'dir':'למטה','who':'sod1820','img':'e1820a.jpg','slug':'משיח-טבת-עשירי-1820','note':'הצופן המדהים משיח טבת עשירי בדילוג 1820'},
   {'t':'בן יוסף','skip':1820,'dir':'לאחור','who':'יניב לוי','img':'e1820b.jpg','slug':'בןיוסף-1820','note':'דילוג 1820: בן יוסף, יוסף בני חי, העודנו חי, לשבור אל יוסף'}],'vid':[]},
 '14':{'els':[{'t':'שש שבע','skip':14,'dir':'קדימה','who':'יניב לוי','img':'e14.jpg','slug':'שש-שבע-14','note':'שש שבע · שבע מעשה הראה'}],
   'vid':[{'t':'טיסה 1073 — 14,000 רגל, 363 והנחיתה בסעודיה | רמזים חזקים','img':'v14a.jpg','url':S+'/post/flydubai-fz1073-363-14000-remzei-geula'},
          {'t':'המטוס ירד מגובה 14 אלף רגל','img':'v14b.jpg','url':S+'/video/ad10e264c5b1d2e44cc4ffab6a84ff53'}]},
 '424':{'els':[{'t':'מגלת אסתר','skip':424,'dir':'למטה','who':'אהרן בוחניק','img':'e424.jpg','slug':'מגלתאסתר-424','note':'הדילוג היחיד בתורה של מגלת אסתר; בפסוק שמתחתיו «וישב חרון אף»'}],
   'vid':[{'t':'דונלד טראמפ יוצא על האפיפיור — משיח בן דוד = 424','img':'v424a.jpg','url':S+'/post/'+'%d7%91%d7%99%d7%a7%d7%95%d7%a8-%d7%98%d7%a8%d7%90%d7%9e%d7%a4-%d7%91%d7%a2%d7%a8%d7%91-%d7%a9%d7%9e%d7%97%d7%aa-%d7%aa%d7%95%d7%a8%d7%94-%d7%9e%d7%a9%d7%99%d7%97-%d7%91%d7%9f-%d7%93%d7%95%d7%93-4'},
          {'t':'בולענים במצרים בפרשת המכות 424','img':'v424b.jpg','url':S+'/post/'+'%d7%91%d7%95%d7%9c%d7%a2%d7%a0%d7%99%d7%9d-%d7%91%d7%9e%d7%a6%d7%a8%d7%99%d7%9d-%d7%91%d7%a4%d7%a8%d7%a9%d7%aa-%d7%94%d7%9e%d7%9b%d7%95%d7%aa-424'}]},
 '631':{'els':[],'vid':[{'t':'רמזים מתקיפת ישראל באירן — מלך ישראל = 631','img':'v631.jpg','url':S+'/post/'+'%d7%a8%d7%9e%d7%96%d7%99%d7%9d-%d7%9e%d7%aa%d7%a7%d7%99%d7%a4%d7%aa-%d7%99%d7%a9%d7%a8%d7%90%d7%9c-%d7%91%d7%90%d7%99%d7%a8%d7%9f-%d7%9113-6-%d7%91%d7%92%d7%99%d7%9e%d7%98%d7%a8%d7%99%d7%94-%d7%9e'}],
   'elsNote':{'t':'מלך ישראל','skip':103,'dir':'לאחור','who':'מנוע התגליות','book':'דברים','note':'ציר של 8 אותיות כדילוג בכל התנ״ך; המספר 631 הוא אחד ממספרי העוגן של הרשומה. עדות, לא ניבוי.'}},
 '1237':{'els':[],'vid':[{'t':'רמזים חזקים ממבצע «שאגת הארי» · 1237','img':'v1237a.jpg','url':S+'/post/'+'%d7%a8%d7%9e%d7%96%d7%99%d7%9d-%d7%97%d7%96%d7%a7%d7%99%d7%9d-%d7%a8%d7%90%d7%a9%d7%95%d7%a0%d7%99%d7%99%d7%9d-%d7%9e%d7%9e%d7%91%d7%a6%d7%a2-%d7%a9%d7%90%d7%92%d7%aa-%d7%94%d7%90%d7%a8%d7%99-123'},
          {'t':'הצפון כולו רותח · רמזי 1237 התגלות ו־588 גוג ומגוג','img':'v1237b.jpg','url':'https://www.youtube.com/watch?v=mUKageoakiQ'}]},
}
X['finds']={'1237':[d for d in o['GATE']['disc'] if d['v']==1237]}
json.dump(X,open('x.json','w'),ensure_ascii=False)
open('src/data2.js','w',encoding='utf8').write('const X='+json.dumps(X,ensure_ascii=False,separators=(',',':'))+';')
print(len(json.dumps(X,ensure_ascii=False)))
