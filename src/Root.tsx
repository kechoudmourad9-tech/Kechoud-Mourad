import { PatateEdit, PATATE_FRAMES } from "./patate/PatateEdit";
import { Mont3, MONT3_FRAMES } from "./mont3/Mont3";
import { TuringEdit, TURING_FRAMES } from "./turing/TuringEdit";
import { RapportEdit, RAPPORT_FRAMES } from "./rapport/RapportEdit";
import { EiffelTower, EIFFEL_FRAMES } from "./eiffel/EiffelTower";
import { Mont2, MONT2_FRAMES } from "./mont2/Mont2";
import { RouteEdit, ROUTE_FRAMES } from "./route/RouteEdit";
import { SERIES_FRAMES, SeriesEdit } from "./series/SeriesEdit";
import { CX_FRAMES, CX_SHEETS, CxEdit, CxSheet } from "./cx/CxEdit";
import { POV_FRAMES, PovEdit } from "./pov/PovEdit";
import { INFO_FRAMES, InfoEdit } from "./info/InfoEdit";
import { TERRE_FRAMES, TerreEdit } from "./terre/TerreEdit";
import { SUITES_FRAMES, SuitesEdit } from "./suites/SuitesEdit";
import { Composition } from "remotion";
import { Edit } from "./Edit";
import { VIDEO } from "./theme";
import { DarijaEdit } from "./darija/DarijaEdit";
import { TOTAL } from "./darija/timeline";
import { MATHS_FRAMES, MathsEdit } from "./maths/MathsEdit";
import { POMME_FRAMES, PommeEdit } from "./pomme/PommeEdit";
import { ENSEMBLES_FRAMES, EnsemblesEdit } from "./pomme/EnsemblesEdit";
import { MEDIAS_FRAMES, MediasEdit } from "./pomme/MediasEdit";
import { GALATIA_FRAMES, GalatiaTrailer } from "./galatia/GalatiaTrailer";
import { STORY_FRAMES, GalatiaStory } from "./galatia/GalatiaStory";
import { EXPOSE_FRAMES, ExposeEdit } from "./expose/ExposeEdit";
import { LANGUES_FRAMES, LanguesEdit } from "./langues/LanguesEdit";
import { NEONEXI_FRAMES, NeoNexiEdit } from "./neonexi/NeoNexiEdit";
import { DOODLE_FRAMES, TopologyDoodle } from "./doodle/TopologyDoodle";
import { TOPO_FRAMES, TopologyExplainer } from "./doodle/TopologyExplainer";
import { RELATIONS_FRAMES, RelationsEdit } from "./relations/RelationsEdit";

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="Edit"
    component={Edit}
    durationInFrames={VIDEO.durationInFrames}
    fps={VIDEO.fps}
    width={VIDEO.width}
    height={VIDEO.height}
  />
  <Composition id="Darija" component={DarijaEdit} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="Maths" component={MathsEdit} durationInFrames={MATHS_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Pomme" component={PommeEdit} durationInFrames={POMME_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Ensembles" component={EnsemblesEdit} durationInFrames={ENSEMBLES_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Medias" component={MediasEdit} durationInFrames={MEDIAS_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Galatia" component={GalatiaTrailer} durationInFrames={GALATIA_FRAMES} fps={30} width={1920} height={1080} />
  <Composition id="GalatiaStory" component={GalatiaStory} durationInFrames={STORY_FRAMES} fps={30} width={1920} height={1080} />
  <Composition id="Expose" component={ExposeEdit} durationInFrames={EXPOSE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Langues" component={LanguesEdit} durationInFrames={LANGUES_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="NeoNexi" component={NeoNexiEdit} durationInFrames={NEONEXI_FRAMES} fps={30} width={1920} height={1080} />
  <Composition id="TopologyDoodle" component={TopologyDoodle} durationInFrames={DOODLE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="TopologyExplainer" component={TopologyExplainer} durationInFrames={TOPO_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Relations" component={RelationsEdit} durationInFrames={RELATIONS_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Suites" component={SuitesEdit} durationInFrames={SUITES_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Terre" component={TerreEdit} durationInFrames={TERRE_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Info" component={InfoEdit} durationInFrames={INFO_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Pov" component={PovEdit} durationInFrames={POV_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Cx" component={CxEdit} durationInFrames={CX_FRAMES} fps={30} width={1920} height={1080} />
  <Composition id="CxSheet" component={CxSheet} durationInFrames={CX_SHEETS} fps={30} width={1920} height={1080} />
  <Composition id="Series" component={SeriesEdit} durationInFrames={SERIES_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Route" component={RouteEdit} durationInFrames={ROUTE_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Mont2" component={Mont2} durationInFrames={MONT2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Turing" component={TuringEdit} durationInFrames={TURING_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Eiffel" component={EiffelTower} durationInFrames={EIFFEL_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Rapport" component={RapportEdit} durationInFrames={RAPPORT_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Mont3" component={Mont3} durationInFrames={MONT3_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Patate" component={PatateEdit} durationInFrames={PATATE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
