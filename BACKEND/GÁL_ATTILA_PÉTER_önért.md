# Önértékelés - Gál Attila Péter
A projekt elején én elkezdtem és fel is építettem a projekt backendjét majdnem teljesen, egy nagyobb problémával: RazorPages-re alapoztam, mert elnéztem. Tehát újra kellett kezdeni. A migrations-t és a modelleket meg tudtuk menteni, de elment a kedvem a projekttől. Megpróbáltam AI-val behozni a lemaradást, és úgy ahogy vagy szétszedte a codebase-t. Tehát nagyon sok idő elment a helytelen AI használattal. Megoldalni megoldottuk ugyan, de elég fájdalmas volt. Feri ötlete volt, hogy ha lúd, akkor már legyen kövér, és implementáltunk authentikációt is, elkülönítve a vendég és az admin felületeket. Egy kis változtatást viszont csináltam az adatbázis struktúrában, ami eltért a feladattól: a vendégeket lehet törölni, viszont adózás és elszámolás szempontból fontos, hogy a Booking ne kaszkádoljon vele, csak null legyen a vendég mező. 

## Amit másképp csinálnék:
Kevesebb AI, és helyesen kezdeném el a projektet, hogy ne menjen el a kedvem tőle.

## Amit jól csináltam:
Az adatbázis felépítésére büszke vagyok viszonylag. Illetve arra is, hogy nem felejtettem el erősen típusos nyelvekben programozni, mert egyébként egy jó ideje csak scriptnyelvet használtam...