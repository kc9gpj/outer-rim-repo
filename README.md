# Outer Rim Survivors

Survive waves across six planets and the Death Star. Normal and Hurry share the same opening wave tempo, enemy scaling, and XP per crystal. Hurry enemies move 5% faster. Hurry reaches its finale at 15 minutes. Normal continues with four more wave formations and reaches its finale at 30 minutes. The first four sectors open the next planet at the timer. Defeat the remaining Mustafar bosses to board the Death Star. Spend Galactic Credits on permanent upgrades between runs.

[Play Outer Rim Survivors](https://kc9gpj.github.io/outer-rim-repo/)

## Two-player co-op

Pick an operative and choose **Browse Public Games**, then select a mission to join. New runs are public by default. Uncheck **Public game** before deploying or switch to private in the pause menu. **Invite player** also works for private games. Both players keep the Galactic Credits, rescues, and sector unlocks earned while they are connected, including while downed. Late joins earn from that point onward. The host keeps the mission checkpoint. If one operative falls, follow the green revive chest marker to bring them back. After a win or loss, the host can choose **Redeploy** to restart with the same wingmate. Keep the host tab open.

Firebase lists rooms and connects the browsers. Gameplay travels directly over WebRTC. Networks that block direct connections may prevent joining. Google sign-in is optional and syncs Galactic Credits, shop upgrades, sector clears, and rescues. Signed-in players can resume one saved mission across browsers. Checkpoints sync on pause, level-ups, chest reveals, and every 30 seconds of mission time. If two saves differ and both changed, choose which to keep. Choosing cloud remembers that preference for future conflicts on this browser and Google account. In co-op the host owns the checkpoint.

## Weapons and evolutions

Each GIF shows rank I on the left and the evolution on the right. To evolve a weapon, reach rank VI, equip a matching passive, and open a miniboss chest from 8:00 in Normal or 4:00 in Hurry.

| Weapon and evolution | Weapon and evolution |
| --- | --- |
| **Saber sweep → Shatterpoint**<br>![Saber sweep → Shatterpoint](media/saber.gif) | **Saber throw → Returning Star**<br>![Saber throw → Returning Star](media/throw.gif) |
| **Force pulse → Force Maelstrom**<br>![Force pulse → Force Maelstrom](media/pulse.gif) | **Force Push → Force Repulse**<br>![Force Push → Force Repulse](media/fault.gif) |
| **Ion chain → Ion Supernova**<br>![Ion chain → Ion Supernova](media/arc.gif) | **Force Lightning → Emperor’s Wrath**<br>![Force Lightning → Emperor’s Wrath](media/lightning.gif) |
| **E-11 blaster → Heavy Repeater**<br>![E-11 blaster → Heavy Repeater](media/bolt.gif) | **Wookiee bowcaster → Siege Bowcaster**<br>![Wookiee bowcaster → Siege Bowcaster](media/caster.gif) |
| **Thermal detonator → Baradium Charge**<br>![Thermal detonator → Baradium Charge](media/thermal.gif) | **Incendiary Grenade → Firestorm**<br>![Incendiary Grenade → Firestorm](media/remote.gif) |
| **Cryo projector → Carbonite Storm**<br>![Cryo projector → Carbonite Storm](media/cryo.gif) | **Drain field → Life Drain**<br>![Drain field → Life Drain](media/siphon.gif) |
| **Fulcrum Blades → Fulcrum Reversal**<br>![Fulcrum Blades → Fulcrum Reversal](media/twins.gif) | **Force Crush → Singularity**<br>![Force Crush → Singularity](media/well.gif) |
| **Stormtrooper squad → 501st Detachment**<br>![Stormtrooper squad → 501st Detachment](media/echo.gif) | **Force Choke → Crushing Grip**<br>![Force Choke → Crushing Grip](media/choke.gif) |
| **Crimson Cleave → Executioner’s Cross**<br>![Crimson Cleave → Executioner’s Cross](media/cleave.gif) | **Sith Gauntlet → Dark Bastion**<br>![Sith Gauntlet → Dark Bastion](media/gauntlet.gif) |
| **Saber Rotors → Four-Armed Onslaught**<br>![Grievous and his evolved saber rotors](media/rotors.gif) | **Divided Blades → Reckoning**<br>![Anakin and his evolved dual sabers](media/sundering.gif) |
| **Saberstaff → Duel of the Fates**<br>![Maul striking forward and reversing into a full sweep](media/staff.gif) | **Wrist Rockets → Bounty Barrage**<br>![Boba targeting enemy clusters](media/rockets.gif) |

## Operatives

Start with Mace Windu, Luke Skywalker, or Kit Fisto. Rescue Ahsoka on Tatooine, Leia on Hoth, and Chewbacca on Endor. Vader starts with Force Choke. It lifts three enemies at rank I, four at rank III, five at rank IV, and six at rank VI. Crushing Grip lifts ten and strikes one nearby foe with lightning. On Mustafar, follow Vader’s signal and defeat him to unlock him. Move out of his marked Force grip or sidestep his close saber cut. Clear Hoth for Yoda, Endor for the Stormtrooper, and Mustafar for Anakin Skywalker. Clear the Death Star to unlock Darth Sidious. Follow the green **R** markers on the minimap to find rescue camps.

Geonosis has two independent rescues. From deployment, head **northeast for General Grievous** or **southwest for Boba Fett**. Defeat the six guards at either camp and approach the captive to unlock him. You can rescue them in either order.

![Playable operatives](media/operatives.png)

## Enemies by sector

Regular waves switch between one to three enemy types per phase. Each sector has its own sequence of swarms, marching lines, scattered hunters, columns, fans, pincers and closing rings. Named encounters and vehicle patrols can overlap them.

| Sector | Local patrol | Movement |
| --- | --- | --- |
| Tatooine | Scavenger skiff | Commits to a straight pass through your last position. |
| Hoth | Feral tauntaun | Bounds forward, then slows between strides. |
| Endor | Ewok glider | Banks in long curves. |
| Geonosis | Mounted picador | Circles in from a flank, then closes fast. |
| Mustafar | Mining platform | Hovers in place, then surges forward. |
| Death Star | Interrogator droid | Circles at close range before diving in. |
| Naboo | STAP rider | Slaloms through the infantry. |

![Patrols, timed minibosses and final boss on Tatooine](media/tatooine.png)

On **Hoth**, an occasional four-legged AT-AT advances slowly and sights two heavy cannon shots that can break ice pillars. It patrols independently of the AT-ST sector boss.

![Patrols, timed minibosses and final boss on Hoth](media/hoth.png)

On **Endor**, hunting parties of four to six Ewoks ambush scout troopers with spears. Scouts return blaster fire, and either side can hit you in the crossfire. Meanwhile, boar-wolf packs sweep in from a flank and close for a bite. They replace half the regular seeker droids. The remaining seekers still form rings. The two-legged AT-ST patrol moves faster than the Hoth walker and fires a quicker pair of bolts. Each sector fields at most one patrol walker at a time.

![Patrols, timed minibosses and final boss on Endor](media/endor.png)

![Patrols, timed minibosses and final boss on Geonosis](media/geonosis.png)

![Patrols, timed minibosses and final boss on Mustafar](media/mustafar.png)

On the **Death Star**, marked gantries connect large reactor decks across open shafts. Follow the floor arrows to a crossing. Stormtroopers advance in fireteams, Royal Guards telegraph force-pike thrusts, and heavy troopers fire paired repeater bursts. Tavion Axmis and Desann lead two of the miniboss encounters. The final encounter pits you against Galak Fyyar in his combat suit. Station music and combat audio come from *Jedi Knight II: Jedi Outcast*.

![Death Star patrols, minibosses and Galak Fyyar](media/death-star.png)

On **Naboo**, unlocked by clearing Tatooine, B1 swarms give way to marching fronts, scattered STAP riders and pincers. Gungans lob blue plasma boomas and droids fire on your operative. Occasional Trade Federation AATs telegraph cannon blasts. A fambaa sometimes runs up and deploys a small ten-second shield that absorbs 70% of incoming damage for nearby Gungan troops. The tank cannon uses a Trade Federation vehicle attack from *Galactic Battlegrounds*. The shield uses a force-field activation from *Jedi Academy*. Both armies target the operatives. The diamond east of spawn marks the Theed generator. Enter at any time to challenge Darth Maul while the armies stay outside. The battlefield plays *The Droid Invasion*, and the generator switches to *Duel of the Fates*. Gungan and OOM command calls share a cooldown. The blue booma impact comes from the droid battle in *The Phantom Menace*. Launch effects and unit calls come from *Galactic Battlegrounds*, with saber spins from *Jedi Academy*.

Defeating Maul unlocks his **Saberstaff**. The leading blade brands an enemy and the trailing blade deals double damage to a branded target. Repulsor Boots evolve the staff into **Duel of the Fates**. Build up a short run and reverse direction. Both blades sweep a full circle with 8% more base reach and 18% more damage than a straight strike. Branded targets take double damage.

## Field supplies and progression

Walk into sector containers or break them with a weapon to release supplies and rare attacks. A seismic charge drops at your feet, then flashes and releases a blue shockwave. [Watch the drop](media/seismic-drop.mp4). Other rare pickups call in Y-wings, TIE bombers, a Death Star superlaser, or an eight-second Star Destroyer orbital strike.

The minimap tracks supply pods, chests, rescue camps, field upgrades, and the sector landmark. Two distant field upgrades appear in each sector. When all passive slots are full, the landmark can offer a guarded evolution partner in a bonus slot.

The Upgrade Shop spends Galactic Credits on permanent ranks. Mission progress and total active play time save in the current browser. Test Run lets you try weapons and rare pickups from the menu.

## Upgrade chests

Each timed miniboss wave has one chest, carried by its leader. It holds one, three, or five rewards.

![Five-reward chest flyby](media/chest-flyby.gif)
