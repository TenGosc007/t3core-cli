import { MemoryRouter, Route, Routes } from "react-router";

import { Layout } from "./components/Layout";
import { getInitialEntries, getJoinEntries, ROUTES, type RoutePath } from "./navigation";
import { About } from "./screens/About";
import { BoardVariant } from "./screens/BoardVariant";
import { Difficulty } from "./screens/Difficulty";
import { FirstPlayer } from "./screens/FirstPlayer";
import { Game } from "./screens/Game";
import { GameMode } from "./screens/GameMode";
import { GameType } from "./screens/GameType";
import { Home } from "./screens/Home";
import { JoinRoom } from "./screens/JoinRoom";
import { Level } from "./screens/Level";
import { Online } from "./screens/Online";
import { Records } from "./screens/Records";
import { Room } from "./screens/Room";
import { Settings } from "./screens/Settings";

type AppProps = {
  initialScreen?: RoutePath;
  /** Code of the room to join at once, from `--join`. */
  joinCode?: string | null;
};

export const App = ({
  initialScreen = ROUTES.home,
  joinCode = null,
}: AppProps) => {
  const initialEntries =
    joinCode === null
      ? getInitialEntries(initialScreen)
      : getJoinEntries(joinCode);

  return (
    <Layout>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path={ROUTES.home} element={<Home />} />
          <Route path={ROUTES.settings} element={<Settings />} />
          <Route path={ROUTES.gameType} element={<GameType />} />
          <Route path={ROUTES.gameMode} element={<GameMode />} />
          <Route path={ROUTES.board} element={<BoardVariant />} />
          <Route path={ROUTES.difficulty} element={<Difficulty />} />
          <Route path={ROUTES.firstPlayer} element={<FirstPlayer />} />
          <Route path={ROUTES.level} element={<Level />} />
          <Route path={ROUTES.online} element={<Online />} />
          <Route path={ROUTES.joinRoom} element={<JoinRoom />} />
          <Route path={ROUTES.room} element={<Room />} />
          <Route path={ROUTES.game} element={<Game />} />
          <Route path={ROUTES.records} element={<Records />} />
          <Route path={ROUTES.about} element={<About />} />
        </Routes>
      </MemoryRouter>
    </Layout>
  );
};
