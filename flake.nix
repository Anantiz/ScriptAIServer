{
  description = "ScriptAI: research-and-write pipeline for short-form video scripts";

  inputs = {
    # The app lives in a git submodule (content/script_ai)
    self.submodules = true;
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = import nixpkgs { inherit system; };

        python = pkgs.python3.withPackages (ps: with ps; [
          anthropic
          mistralai
          beautifulsoup4
          python-dotenv
          asgiref
          fastapi
          httpx
          uvicorn
          pydantic
        ]);

        # The app writes logs/, scripts/ and persistent_data/ relative to its cwd and
        # reads app/data/ from there, so it runs from a writable state directory
        # that links back to the read-only sources in the store.
        appSrc = pkgs.runCommand "scriptai-src" { } ''
          mkdir -p $out
          cp -r ${./content/script_ai/app} $out/app
        '';

        scriptai = pkgs.writeShellApplication {
          name = "scriptai";
          text = ''
            # Load .env from where the command is launched (or SCRIPTAI_ENV_FILE)
            env_file="''${SCRIPTAI_ENV_FILE:-$PWD/.env}"
            if [ -f "$env_file" ]; then
              set -a
              # shellcheck disable=SC1090
              . "$env_file"
              set +a
            fi

            state="''${SCRIPTAI_STATE_DIR:-''${XDG_STATE_HOME:-$HOME/.local/state}/scriptai}"
            mkdir -p "$state"
            ln -sfn ${appSrc}/app "$state/app"
            cd "$state"
            exec ${python}/bin/python3 ${appSrc}/app/main.py "$@"
          '';
        };
      in
      {
        packages.default = scriptai;
        packages.scriptai = scriptai;

        apps.default = {
          type = "app";
          program = "${scriptai}/bin/scriptai";
          meta.description = "Run the ScriptAI API server";
        };

        devShells.default = pkgs.mkShell {
          packages = [
            python
            pkgs.openssl          # build.sh generates self-signed certs
            pkgs.docker-compose   # full stack (nginx + app) via ./build.sh
          ];
          shellHook = ''
            echo "ScriptAI dev shell"
            echo "  API only : cd content/script_ai && python3 app/main.py"
            echo "  Full stack (needs virtualisation.docker.enable) : ./build.sh"
          '';
        };
      });
}
