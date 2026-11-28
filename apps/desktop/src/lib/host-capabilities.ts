export interface DockerCapability {
  available: boolean;
  version?: string;
}

export interface KubernetesCapability {
  available: boolean;
  version?: string;
  context?: string;
  namespace?: string;
}

export interface HostCapabilities {
  docker: DockerCapability;
  kubernetes: KubernetesCapability;
}

export const emptyCapabilities: HostCapabilities = {
  docker: { available: false },
  kubernetes: { available: false },
};
