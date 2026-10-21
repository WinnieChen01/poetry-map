// Building marks traced from the user-supplied August 2015 Morningside map.
// The background and hit regions share the same reference orientation:
// Broadway to the left, Amsterdam to the right, 120th above 114th.
import { campusFootprints } from "./campus-footprints.ts";
type CampusBuilding = { name: string; points: string; key?: string; path?: string };
const trace = (name: string, points: string, key?: string): CampusBuilding => ({
  name, key, points: points.split(" ").map(pair => {
    const [x, y] = pair.split(",").map(Number);
    return `${(x * 1102 / 1376).toFixed(2)},${(y * 1427 / 1780).toFixed(2)}`;
  }).join(" "),
});
// Calibrate the plan's outlines to the finished artwork's street/campus edges.
// Every point remains in the map's 1102 x 1427 viewBox; only hit geometry moves.
const xAnchors = [[0,0],[156,160.5],[276,275],[290,290],[373,365],[418,381],[439,410],[592,558],[750,700],[765,723.5],[978,967],[1102,1102]];
const yAnchors = [[0,0],[294,294],[727,727],[946,954],[1055,1060],[1160,1164],[1270,1277],[1376,1380],[1427,1427]];
function align(value: number, anchors: number[][]): number {
  const next = anchors.findIndex(point => point[0] >= value);
  const i = next < 0 ? anchors.length - 1 : Math.max(1, next);
  const [from,to] = anchors[i];
  const [previousFrom,previousTo] = anchors[i-1];
  return previousTo + (value - previousFrom) / (from - previousFrom) * (to - previousTo);
}
function alignPoints(value: string): string {
  return value.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${align(Number(x), xAnchors).toFixed(2)},${align(Number(y), yAnchors).toFixed(2)}`);
}

export const campusBuildings: CampusBuilding[] = [
  trace("Broadway", "510,374 534,374 534,1707 510,1707"),
  trace("Amsterdam Avenue", "944,374 968,374 968,1707 944,1707"),
  trace("120th Street", "215,350 1209,350 1209,378 215,378"),
  trace("116th Street", "215,892 1209,892 1209,929 215,929"),
  trace("114th Street", "215,1175 1209,1175 1209,1198 215,1198"),
  trace("Riverside Park", "0,0 160,0 178,250 135,390 175,800 170,1000 210,1300 260,1580 280,1710 168,1710 120,1400 68,1200 45,900 42,650 15,430"),
  trace("Morningside Park", "1155,0 1376,0 1376,1708 1255,1708 1229,1500 1240,1290 1227,1060 1241,905 1230,650 1217,400 1195,180"),
  trace("Barnard College", "362,384 465,384 465,884 362,884"),
  trace("College Walk", "550,895 933,895 933,929 550,929"),
  trace("Low Plaza", "657,815 824,815 824,882 657,882"),
  trace("Butler Library", "674,1082 688,1082 688,1071 795,1071 795,1082 808,1082 808,1168 674,1168"),
  trace("Low Library", "689,697 709,697 709,683 771,683 771,697 791,697 791,773 776,773 776,788 703,788 703,773 689,773"),
  trace("Uris / University Hall", "685,541 699,541 699,515 711,493 729,484 751,484 770,494 782,516 782,541 795,541 795,619 685,619"),
  trace("John Jay", "829,1129 933,1129 933,1168 829,1168"),
  trace("Wallach", "899,1057 933,1057 933,1129 899,1129"),
  trace("Hartley", "899,982 933,982 933,1046 899,1046"),
  trace("Hamilton", "827,934 933,934 933,965 827,965"),
  trace("Lerner Hall", "549,1081 651,1081 651,1129 549,1129"),
  trace("Bookstore", "549,1065 651,1065 651,1081 549,1081"),
  trace("Carman", "549,1130 651,1130 651,1168 549,1168"),
  trace("Furnald", "549,973 583,973 583,1048 549,1048"),
  trace("Pulitzer", "549,935 653,935 653,964 549,964"),
  trace("Kent", "827,854 933,854 933,884 827,884"),
  trace("Philosophy", "900,763 933,763 933,839 900,839"),
  trace("Buell", "815,775 852,775 852,805 815,805"),
  trace("Avery", "821,630 858,630 858,706 821,706"),
  trace("St. Paul’s Chapel", "843,720 920,720 920,757 843,757"),
  trace("Dodge / Miller Theatre", "549,854 653,854 653,884 549,884"),
  trace("Lewisohn", "549,763 580,763 580,839 549,839"),
  trace("Earl", "578,720 632,720 632,748 578,748"),
  trace("Mathematics", "549,630 580,630 580,710 549,710"),
  trace("Schermerhorn", "827,554 933,554 933,614 827,614"),
  trace("Havemeyer", "549,566 651,566 651,614 549,614"),
  trace("Fairchild", "628,529 651,529 651,566 628,566"),
  trace("Mudd", "800,405 933,405 933,448 800,448"),
  trace("Computer Science", "872,449 933,449 933,556 872,556"),
  trace("Schapiro CEPSR", "696,418 785,418 785,470 696,470"),
  trace("Pupin", "592,405 683,405 683,438 592,438"),
  trace("Chandler", "549,513 580,513 580,566 549,566"),
  trace("Northwest Corner Building", "549,405 580,405 580,506 549,506"),
  trace("Dodge Gym (below)", "591,477 661,477 661,522 591,522"),
  trace("Barnard Hall", "363,696 413,696 413,778 363,778"),
  trace("Lehman", "363,577 407,577 407,675 363,675"),
  trace("The Diana Center", "425,500 465,500 465,573 425,573"),
  trace("Altschul", "363,511 407,511 407,560 363,560"),
  trace("Milbank", "363,394 463,394 463,420 363,420"),
  trace("Fiske", "363,421 388,421 388,497 363,497"),
  trace("Brinckerhoff", "439,421 463,421 463,497 439,497"),
  trace("Sulzberger", "363,783 464,783 464,803 363,803"),
  trace("Hewitt", "363,804 388,804 388,884 363,884"),
  trace("Brooks", "389,862 437,862 437,884 389,884"),
  trace("Reid", "438,846 463,846 463,884 438,884"),
  trace("Greene (Law)", "1001,774 1056,774 1056,873 1001,873"),
  trace("Wien", "1087,798 1145,798 1145,884 1087,884"),
  trace("Greene Annex", "1117,781 1145,781 1145,798 1117,798"),
  trace("Faculty House", "1153,782 1200,782 1200,830 1153,830"),
  trace("President’s House", "1176,838 1200,838 1200,884 1176,884"),
  trace("East Campus", "1143,674 1198,674 1198,773 1143,773"),
  trace("International Affairs", "1001,661 1096,661 1096,701 1001,701"),
  trace("Heyman Center", "1143,650 1198,650 1198,669 1143,669"),
  trace("Casa Italiana", "984,717 1011,717 1011,752 984,752"),
  trace("Butler Hall", "1133,513 1214,513 1214,564 1133,564"),
  trace("Interchurch Center", "224,384 324,384 324,470 224,470"),
  trace("Schapiro", "309,1008 374,1008 374,1035 309,1035"),
  trace("Watson", "330,1068 354,1068 354,1112 330,1112"),
  trace("Knox Hall", "366,117 446,117 446,137 366,137"),
  trace("Woodbridge", "205,997 246,997 246,1036 205,1036"),
  trace("Teachers College", "538,245 929,245 929,348 538,348"),
  trace("William and June Warren", "990,982 1040,982 1040,1035 990,1035"),
  trace("Warren", "1129,945 1168,945 1168,977 1129,977"),
  trace("Mount Sinai St. Luke’s Hospital", "989,1067 1080,1067 1080,1172 989,1172"),
  trace("St. John the Divine", "1036,1376 1306,1376 1306,1518 1036,1518"),
  trace("Elliott", "274,511 321,511 321,536 274,536"),
  trace("Riverside Church", "224,114 324,114 324,231 224,231"),
  trace("Union Theological Seminary", "365,138 464,138 464,349 365,349"),
  trace("Grant’s Tomb", "65,4 156,4 156,154 65,154"),
  trace("Sakura Park", "230,0 330,0 330,77 230,77"),
  trace("Manhattan School of Music", "359,0 461,0 461,77 359,77"),
  trace("Jewish Theological Seminary", "563,0 703,0 703,53 563,53"),
  trace("School of Social Work", "980,115 1028,115 1028,192 980,192"),
  trace("Lenfest", "1029,163 1078,163 1078,212 1029,212"),
  trace("Plimpton", "980,245 1028,245 1028,294 980,294"),
  trace("Thorndike", "588,246 657,246 657,301 588,301"),
  trace("Horace Mann", "539,277 588,277 588,347 539,347"),
  trace("Thompson", "589,302 645,302 645,347 589,347"),
  trace("Macy", "658,246 727,246 727,316 658,316"),
  trace("Main", "660,317 727,317 727,347 660,347"),
  trace("Grace Dodge", "735,246 871,246 871,273 735,273"),
  trace("Russell", "766,310 865,310 865,347 766,347"),
  trace("Whittier", "877,245 929,245 929,348 877,348"),
  trace("Tower", "224,232 275,232 275,273 224,273"),
  trace("River", "234,1202 309,1202 309,1245 234,1245"),
  trace("Columbia Alumni Center", "287,1333 355,1333 355,1392 287,1392"),
  trace("Bank Street College", "366,1468 462,1468 462,1572 366,1572"),
  trace("The School at Columbia", "539,1735 591,1735 591,1780 539,1780"),
  trace("Harmony Hall", "641,1736 666,1736 666,1780 641,1780"),
  trace("McBain", "539,1332 590,1332 590,1437 539,1437"),
  trace("Armstrong", "539,1394 590,1394 590,1437 539,1437"),
  trace("Watt", "605,1256 651,1256 651,1303 605,1303"),
  trace("Broadway Residence Hall", "539,1251 604,1251 604,1303 539,1303"),
  trace("Hogan", "539,1200 582,1200 582,1250 539,1250"),
  trace("Ruggles", "829,1200 878,1200 878,1245 829,1245"),
  trace("Havemeyer Extension", "602,530 623,530 623,564 602,564"),
  trace("Computer Center", "654,558 682,558 682,616 654,616"),
  { name: "Lawn", key: "lawn-west", points: "538,760 578,760 581,766 581,850 578,857 537,857 537,789 535,789 535,767" },
  { name: "Lawn", key: "lawn-east", points: "600,760 640,760 640,775 647,775 647,857 603,857 603,845 600,845" },
].map(building => ({ ...building, points: alignPoints(building.points), path: campusFootprints[building.name] ? alignPoints(campusFootprints[building.name]) : undefined }));
export function isCampusLocation(value: string) {
  return value === "" || campusBuildings.some(building => building.name === value);
}
