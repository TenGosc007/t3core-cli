import { MemoryRouter, Route, Routes } from "react-router";

import { Layout } from "./components/Layout";
import { getInitialEntries, ROUTES, type RoutePath } from "./navigation";
import { About } from "./screens/About";
import { BoardVariant } from "./screens/BoardVariant";
import { Difficulty } from "./screens/Difficulty";
import { FirstPlayer } from "./screens/FirstPlayer";
import { Game } from "./screens/Game";
import { GameMode } from "./screens/GameMode";
import { GameType } from "./screens/GameType";
import { Home } from "./screens/Home";
import { Level } from "./screens/Level";
import { Records } from "./screens/Records";
import { Settings } from "./screens/Settings";

type AppProps = {
  initialScreen?: RoutePath;
};

export const App = ({ initialScreen = ROUTES.home }: AppProps) => {
  return (
    <Layout>
      <MemoryRouter initialEntries={getInitialEntries(initialScreen)}>
        <Routes>
          <Route path={ROUTES.home} element={<Home />} />
          <Route path={ROUTES.settings} element={<Settings />} />
          <Route path={ROUTES.gameType} element={<GameType />} />
          <Route path={ROUTES.gameMode} element={<GameMode />} />
          <Route path={ROUTES.board} element={<BoardVariant />} />
          <Route path={ROUTES.difficulty} element={<Difficulty />} />
          <Route path={ROUTES.firstPlayer} element={<FirstPlayer />} />
          <Route path={ROUTES.level} element={<Level />} />
          <Route path={ROUTES.game} element={<Game />} />
          <Route path={ROUTES.records} element={<Records />} />
          <Route path={ROUTES.about} element={<About />} />
        </Routes>
      </MemoryRouter>
    </Layout>
  );
};
