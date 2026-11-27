import {ExplanationArt} from './ExplanationArt';
import { Activity, BatteryLow, BedDouble, Brain, CalendarClock, CircleGauge, Droplet, Droplets, Eye, Footprints, GlassWater, HeartPulse, Monitor, Moon, PersonStanding, Thermometer, Timer, Waves, Zap, Stethoscope, Utensils, Snowflake, Armchair, Salad, ListChecks } from 'lucide-react';

const topics = [
  ['headache', /headache|head pain|सिर ?दर्द|सिर में दर्द/gi, Brain, Activity, 'Headache', 'सिरदर्द', 'Where you feel the pain', 'दर्द की जगह'],
  ['stress', /stress|tension|तनाव|स्ट्रेस/gi, Zap, Activity, 'Stress', 'तनाव', 'Tension can make a headache feel worse.', 'तनाव से सिरदर्द बढ़ सकता है।'],
  ['fluids', /dehydrat\w*|not drinking enough|पानी की कमी|निर्जलीकरण|डिहाइड्रेशन/gi, Droplets, BatteryLow, 'Low fluid intake', 'पानी की कमी', 'Too little fluid can be a headache trigger.', 'कम पानी पीने से सिरदर्द हो सकता है।'],
  ['water', /\bhydrat\w*|\bwater\b|\bfluids?\b|पानी|तरल/gi, GlassWater, Droplet, 'Hydration', 'पानी पीना', 'Fluids help replace what the body loses.', 'पानी शरीर में तरल की भरपाई करता है।'],
  ['screen', /screen\w*|eye strain|स्क्रीन|आँखों पर ज़ोर/gi, Monitor, Eye, 'Screen time', 'स्क्रीन का समय', 'Long periods of close focus can strain the eyes.', 'लगातार पास देखने से आँखों पर ज़ोर पड़ सकता है।'],
  ['sleep', /sleep\w*|\brest\b|नींद|सोने|आराम/gi, Moon, BedDouble, 'Sleep and rest', 'नींद और आराम', 'How well have you been sleeping?', 'आपकी नींद कैसी रही है?'],
  ['duration', /how long|duration|when did|how many days|कब से|कितनी देर|कितने दिन/gi, CalendarClock, Timer, 'Duration', 'अवधि', 'When did it start?', 'यह कब शुरू हुआ?'],
  ['severity', /mild|sever(?:e|ity)|intens(?:e|ity)|हल्का|तेज़|तीव्रता|गंभीर/gi, Activity, CircleGauge, 'Intensity', 'तीव्रता', 'How strong does it feel?', 'यह कितना तेज़ महसूस होता है?'],
  ['temperature', /fever|thermometer|temperature|बुखार|तापमान|थर्मामीटर/gi, Thermometer, Waves, 'Temperature', 'तापमान', 'A thermometer measures body temperature.', 'थर्मामीटर शरीर का तापमान मापता है।'],
  ['blood-pressure', /blood pressure|\bBP\b|रक्तचाप|ब्लड प्रेशर|बीपी/gi, HeartPulse, CircleGauge, 'Blood pressure', 'रक्तचाप', 'A cuff measures pressure in the arteries.', 'कफ धमनियों का दबाव मापता है।'],
  ['knee', /knees?|घुटन/gi, PersonStanding, Footprints, 'Knee movement', 'घुटने की गति', 'Which movements bring on discomfort?', 'किस हरकत से तकलीफ़ होती है?'],
] as const;

type Diagram = readonly [string, RegExp, typeof Activity, typeof Activity, string, string, string, string];
const actions = {bp_cuff:CircleGauge, thermometer:Thermometer, water:GlassWater, rest:Armchair, walk:Footprints, leg_raise:PersonStanding, ice:Snowflake, doctor:Stethoscope, food_plate:Utensils, salt:Salad};

export function spokenTopic(words:string, scene?:{steps?:{label:string,cue?:string,icon:string}[]}):Diagram|null {
  let latest = -1, winner:Diagram|null = null;
  for (const topic of topics) {
    for (const match of words.matchAll(topic[1])) {
      // Prefer the longer phrase if two concepts end together (e.g. पानी की कमी).
      const position=(match.index||0)+match[0].length;
      if(position>latest){latest=position;winner=topic;}
    }
  }
  const transcript=words.toLocaleLowerCase();
  for(const step of scene?.steps||[]){
    for(const phrase of [step.cue,step.label]){
      if(!phrase || phrase.trim().length<4)continue;
      const index=transcript.lastIndexOf(phrase.toLocaleLowerCase());
      if(index<0 || index+phrase.length<=latest)continue;
      latest=index+phrase.length;
      winner=['step-'+step.icon, /./, ListChecks, actions[step.icon]||Activity, step.label, step.label, '', ''];
    }
  }
  return winner;
}

export function SpokenDiagram({topic,lang}:{topic:Diagram,lang:string}){
  const [, , From, To, en, hi, detail, detailHi] = topic;
  return <figure className="spoken-diagram" data-spoken-cue={topic[0]} key={topic[0]}>
    {['headache','stress','fluids','water','screen','sleep','duration','severity'].includes(topic[0]) ? <ExplanationArt id={topic[0]}/> : <div className="spoken-art" aria-hidden="true">
      <span className="diagram-node"><From size={56} strokeWidth={1.45}/></span>
      <span className="diagram-link"><i/></span>
      <span className="diagram-node diagram-target"><To size={50} strokeWidth={1.45}/></span>
    </div>}
    <figcaption><strong>{lang==='en'?en:hi}</strong>{detail && <span>{lang==='en'?detail:detailHi}</span>}</figcaption>
  </figure>;
}
