// 摺痕計算很重，放到背景跑，捲動才不會頓
import { fold } from './paper.js'
onmessage = e => { const [seed, aspect] = e.data; postMessage({ seed, aspect, solved: fold(seed, aspect) }) }
