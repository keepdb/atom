// Package atom provides the placeholder boundary for the KeepDB declarative
// atom protocol engine.
package atom

const (
	// ModulePath is the public Go module path for this repository.
	ModulePath = "github.com/keepdb/atom"

	// Status marks the current repository state.
	Status = "placeholder"
)

// Capability describes a planned atom engine capability.
type Capability string

const (
	CapabilityCollapse Capability = "collapse"
	CapabilityExpand   Capability = "expand"
	CapabilityGuard    Capability = "guard"
	CapabilityPreset   Capability = "preset"
	CapabilityMatrix   Capability = "matrix"
)

var plannedCapabilities = []Capability{
	CapabilityCollapse,
	CapabilityExpand,
	CapabilityGuard,
	CapabilityPreset,
	CapabilityMatrix,
}

// Capabilities returns the currently planned engine capabilities.
func Capabilities() []Capability {
	capabilities := make([]Capability, len(plannedCapabilities))
	copy(capabilities, plannedCapabilities)
	return capabilities
}

